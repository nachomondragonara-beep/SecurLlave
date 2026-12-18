/**
 * Punto de entrada de Cloudflare Workers para SecurLlave (securllave.com).
 * Configuración en wrangler.jsonc (raíz). La lógica vive en lib/ y se comparte con los tests:
 * - lib/forms/handler.mjs      → POST /api/forms
 * - lib/whatsapp/handler.mjs   → GET/POST /api/whatsapp (sesiones en D1 vía lib/storage/d1.mjs)
 * - www.securllave.com/*       → 301 a https://securllave.com/*
 * - Sirve los archivos estáticos de `dist/` mediante Workers Static Assets (`env.ASSETS`).
 * - Gestiona el asistente de WhatsApp Cloud API en `GET/POST /api/whatsapp` con estado en D1 (`env.DB`, UE).
 * - Gestiona la recepción de formularios web (`custodia`, `contacto`, `alta-cerrajero`) en `POST /api/forms`
 *   con persistencia en D1 (`env.DB`, UE) y adjuntos opcionales en R2 (`env.UPLOADS`, UE).
 */

import { handleFormRequest } from "../lib/forms/handler.mjs";
import { handleRequest as handleWhatsappRequest } from "../lib/whatsapp/handler.mjs";
import { hasStripeConfig, stripeRequest, verifyStripeWebhookSignature } from '../lib/stripe.mjs';
import { CUSTODY_PLANS } from '../lib/precios.mjs';

function makeEnvReader(env) {
  return (name) => {
    if (!env || typeof env !== "object") return "";
    const val = env[name];
    return typeof val === "string" ? val : "";
  };
}

export default {
  async fetch(request, env, _ctx) {
    const url = new URL(request.url);

    try {
      if (url.hostname === "www.securllave.com") {
        const canonical = new URL(request.url);
        canonical.hostname = "securllave.com";
        canonical.protocol = "https:";
        return Response.redirect(canonical.toString(), 301);
      }

      const envGet = makeEnvReader(env);

      if (url.pathname === "/api/whatsapp") {
        return await handleWhatsappRequest(request, {
          env: envGet,
          db: env?.DB,
          origin: url.origin,
        });
      }

      if (url.pathname === "/api/forms" || (url.pathname === "/" && request.method === "POST")) {
        return await handleFormRequest(request, {
          env: envGet,
          db: env?.DB,
          uploads: env?.UPLOADS,
        });
      }

      if (url.pathname === "/api/health" && request.method === "GET") {
        return Response.json({
          ok: true,
          service: "securllave",
          platform: "cloudflare-workers",
          hasDb: Boolean(env?.DB),
          hasUploads: Boolean(env?.UPLOADS),
        });
      }

      // --- Stripe Checkout, Webhook y Customer Portal ---
    if (request.method === 'POST' && url.pathname === '/api/checkout') {
      if (!hasStripeConfig(env)) {
        return new Response(JSON.stringify({ ok: false, error: 'stripe_not_configured' }), {
          status: 503,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const body = await request.json().catch(() => null);
      const plan = body?.plan;
      const nombre = String(body?.nombre || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const telefono = String(body?.telefono || '').trim();
      const zona = String(body?.zona || '').trim();
      const aceptacionTerminos = body?.aceptacionTerminos === true;
      const aceptacionRenovacion = body?.aceptacionRenovacion === true;

      if (plan !== 'basico' && plan !== 'intermedio') {
        return new Response(JSON.stringify({ ok: false, error: 'invalid_plan' }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      if (!nombre || !email || !telefono || !zona || !aceptacionTerminos || !aceptacionRenovacion) {
        return new Response(JSON.stringify({ ok: false, error: 'missing_required_fields_or_consent' }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }

      const importeCent = Math.round(CUSTODY_PLANS[plan].priceEur * 100);
      if (!Number.isInteger(importeCent) || importeCent <= 0) {
        return new Response(JSON.stringify({ ok: false, error: 'price_catalog_missing' }), {
          status: 500,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }

      const priceId = plan === 'basico' ? env.STRIPE_PRICE_BASICO : env.STRIPE_PRICE_INTERMEDIO;
      const orderCode =
        'SL-' +
        new Date().toISOString().slice(0, 10).replace(/-/g, '') +
        '-' +
        crypto.randomUUID().slice(0, 6).toUpperCase();

      // No sobrescribir datos de un cliente existente antes de confirmar el pago
      await env.DB.prepare(
        "INSERT OR IGNORE INTO customers (email, nombre, telefono, zona, updated_at) VALUES (?1, ?2, ?3, ?4, datetime('now'))"
      ).bind(email, nombre, telefono, zona).run();

      const cust = await env.DB.prepare('SELECT id, stripe_customer_id FROM customers WHERE email = ?1')
        .bind(email).first();

      const session = await stripeRequest(env.STRIPE_SECRET_KEY, '/checkout/sessions', {
        mode: 'subscription',
        locale: 'es',
        billing_address_collection: 'auto',
        customer_email: cust?.stripe_customer_id ? undefined : email,
        customer: cust?.stripe_customer_id || undefined,
        success_url: 'https://securllave.com/gracias-compra?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: 'https://securllave.com/#planes',
        line_items: [{ price: priceId, quantity: 1 }],
        metadata: { plan, nombre, telefono, zona, order_code: orderCode },
        subscription_data: { metadata: { plan, order_code: orderCode } },
      });

      await env.DB.prepare(
        "INSERT INTO orders (order_code, checkout_session_id, customer_id, plan, importe_cent, moneda, estado) " +
        "VALUES (?1, ?2, ?3, ?4, ?5, 'eur', 'pending')"
      ).bind(orderCode, session.id, cust.id, plan, importeCent).run();

      return new Response(JSON.stringify({ url: session.url, order_code: orderCode }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    if (request.method === 'POST' && url.pathname === '/api/stripe/webhook') {
      const rawBody = await request.text();
      const sigHeader = request.headers.get('Stripe-Signature') || request.headers.get('stripe-signature') || '';
      const check = await verifyStripeWebhookSignature(rawBody, sigHeader, env.STRIPE_WEBHOOK_SECRET);
      if (!check.valid) {
        return new Response(JSON.stringify({ ok: false, error: check.reason }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const event = JSON.parse(rawBody);
      const existing = await env.DB.prepare('SELECT event_id FROM stripe_events WHERE event_id = ?1')
        .bind(event.id).first();
      if (existing) {
        return new Response(JSON.stringify({ received: true, duplicate: true }), {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }

      const obj = event.data?.object || {};
      if (event.type === 'checkout.session.completed') {
        if (obj.payment_status !== 'paid') {
          return new Response(JSON.stringify({ received: true, ignored: 'payment_not_paid' }), {
            status: 200,
            headers: { 'content-type': 'application/json; charset=utf-8' },
          });
        }
        const email = (obj.customer_details?.email || obj.customer_email || '').toLowerCase();
        const stripeCustId = obj.customer || null;
        const meta = obj.metadata || {};
        if (email && stripeCustId) {
          await env.DB.prepare(
            "UPDATE customers SET stripe_customer_id = COALESCE(stripe_customer_id, ?1), " +
            "nombre = COALESCE(NULLIF(?2, ''), nombre), telefono = COALESCE(NULLIF(?3, ''), telefono), " +
            "zona = COALESCE(NULLIF(?4, ''), zona), updated_at = datetime('now') WHERE email = ?5"
          ).bind(stripeCustId, meta.nombre || '', meta.telefono || '', meta.zona || '', email).run();
        }
        if (obj.id) {
          await env.DB.prepare(
            "UPDATE orders SET estado = 'paid', updated_at = datetime('now') WHERE checkout_session_id = ?1"
          ).bind(obj.id).run();
        }
        const custRow = stripeCustId
          ? await env.DB.prepare('SELECT id FROM customers WHERE stripe_customer_id = ?1').bind(stripeCustId).first()
          : null;
        if (obj.subscription && custRow) {
          const plan = meta.plan || 'basico';
          await env.DB.prepare(
            "INSERT INTO subscriptions (stripe_subscription_id, customer_id, plan, estado, cancel_at_period_end) " +
            "VALUES (?1, ?2, ?3, 'active', 0) " +
            "ON CONFLICT(stripe_subscription_id) DO UPDATE SET estado = 'active', updated_at = datetime('now')"
          ).bind(obj.subscription, custRow.id, plan).run();
        }
      } else if (event.type === 'invoice.paid' && obj.subscription) {
        await env.DB.prepare(
          "UPDATE subscriptions SET estado = 'active', updated_at = datetime('now') WHERE stripe_subscription_id = ?1"
        ).bind(obj.subscription).run();
      } else if (event.type === 'invoice.payment_failed' && obj.customer) {
        await env.DB.prepare(
          "UPDATE subscriptions SET estado = 'past_due', updated_at = datetime('now') " +
          "WHERE customer_id IN (SELECT id FROM customers WHERE stripe_customer_id = ?1)"
        ).bind(obj.customer).run();
      } else if ((event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') && obj.id) {
        const status = event.type === 'customer.subscription.deleted' ? 'canceled' : (obj.status || 'active');
        const cancelAtEnd = obj.cancel_at_period_end ? 1 : 0;
        const pStart = obj.current_period_start ? new Date(obj.current_period_start * 1000).toISOString() : null;
        const pEnd = obj.current_period_end ? new Date(obj.current_period_end * 1000).toISOString() : null;
        await env.DB.prepare(
          "UPDATE subscriptions SET estado = ?1, periodo_inicio = COALESCE(?2, periodo_inicio), " +
          "periodo_fin = COALESCE(?3, periodo_fin), cancel_at_period_end = ?4, updated_at = datetime('now') " +
          "WHERE stripe_subscription_id = ?5"
        ).bind(status, pStart, pEnd, cancelAtEnd, obj.id).run();
      }

      // Registrar idempotencia solo tras procesar correctamente
      await env.DB.prepare(
        "INSERT OR IGNORE INTO stripe_events (event_id, type) VALUES (?1, ?2)"
      ).bind(event.id, event.type).run();

      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    if (request.method === 'POST' && url.pathname === '/api/portal') {
      if (!env?.STRIPE_SECRET_KEY) {
        return new Response(JSON.stringify({ ok: false, error: 'stripe_not_configured' }), {
          status: 503,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const body = await request.json().catch(() => null);
      const sessionId = String(body?.session_id || '').trim();
      if (!sessionId) {
        return new Response(JSON.stringify({ ok: false, error: 'session_id_required' }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const row = await env.DB.prepare(
        "SELECT c.stripe_customer_id FROM orders o JOIN customers c ON c.id = o.customer_id " +
        "WHERE o.checkout_session_id = ?1 AND o.estado = 'paid'"
      ).bind(sessionId).first();
      if (!row?.stripe_customer_id) {
        return new Response(JSON.stringify({ ok: false, error: 'session_not_verified' }), {
          status: 404,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const portal = await stripeRequest(env.STRIPE_SECRET_KEY, '/billing_portal/sessions', {
        customer: row.stripe_customer_id,
        return_url: env.STRIPE_PORTAL_RETURN_URL || 'https://securllave.com/',
      });
      return new Response(JSON.stringify({ url: portal.url }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    return new Response("Not Found", { status: 404 });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(JSON.stringify({
        message: "worker_unhandled_error",
        method: request.method,
        path: url.pathname,
        error: message,
      }));
      
    // --- Stripe Checkout, Webhook y Customer Portal ---
    if (request.method === 'POST' && url.pathname === '/api/checkout') {
      if (!hasStripeConfig(env)) {
        return new Response(JSON.stringify({ ok: false, error: 'stripe_not_configured' }), {
          status: 503,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const body = await request.json().catch(() => null);
      const plan = body?.plan;
      const nombre = String(body?.nombre || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const telefono = String(body?.telefono || '').trim();
      const zona = String(body?.zona || '').trim();
      const aceptacionTerminos = body?.aceptacionTerminos === true;
      const aceptacionRenovacion = body?.aceptacionRenovacion === true;

      if (plan !== 'basico' && plan !== 'intermedio') {
        return new Response(JSON.stringify({ ok: false, error: 'invalid_plan' }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      if (!nombre || !email || !telefono || !zona || !aceptacionTerminos || !aceptacionRenovacion) {
        return new Response(JSON.stringify({ ok: false, error: 'missing_required_fields_or_consent' }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }

      const catalog = preciosMod.PRECIOS || preciosMod.PLANES || preciosMod.default || {};
      const importeCent =
        catalog?.[plan]?.importeCent ??
        catalog?.[plan]?.importe_cent ??
        (plan === 'basico' ? 700 : 2300);
      const priceId = plan === 'basico' ? env.STRIPE_PRICE_BASICO : env.STRIPE_PRICE_INTERMEDIO;
      const orderCode =
        'SL-' +
        new Date().toISOString().slice(0, 10).replace(/-/g, '') +
        '-' +
        crypto.randomUUID().slice(0, 6).toUpperCase();

      await env.DB.prepare(
        "INSERT INTO customers (email, nombre, telefono, zona, updated_at) VALUES (?1, ?2, ?3, ?4, datetime('now')) " +
        "ON CONFLICT(email) DO UPDATE SET nombre = excluded.nombre, telefono = excluded.telefono, zona = excluded.zona, updated_at = datetime('now')"
      ).bind(email, nombre, telefono, zona).run();

      const cust = await env.DB.prepare('SELECT id, stripe_customer_id FROM customers WHERE email = ?1')
        .bind(email).first();

      const session = await stripeRequest(env.STRIPE_SECRET_KEY, '/checkout/sessions', {
        mode: 'subscription',
        locale: 'es',
        billing_address_collection: 'auto',
        customer_email: cust?.stripe_customer_id ? undefined : email,
        customer: cust?.stripe_customer_id || undefined,
        success_url: 'https://securllave.com/gracias-compra?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: 'https://securllave.com/#planes',
        line_items: [{ price: priceId, quantity: 1 }],
        metadata: { plan, nombre, telefono, zona, order_code: orderCode },
        subscription_data: { metadata: { plan, order_code: orderCode } },
      });

      await env.DB.prepare(
        "INSERT INTO orders (order_code, checkout_session_id, customer_id, plan, importe_cent, moneda, estado) " +
        "VALUES (?1, ?2, ?3, ?4, ?5, 'eur', 'pending')"
      ).bind(orderCode, session.id, cust.id, plan, importeCent).run();

      return new Response(JSON.stringify({ url: session.url, order_code: orderCode }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    if (request.method === 'POST' && url.pathname === '/api/stripe/webhook') {
      const rawBody = await request.text();
      const sigHeader = request.headers.get('Stripe-Signature') || request.headers.get('stripe-signature') || '';
      const check = await verifyStripeWebhookSignature(rawBody, sigHeader, env.STRIPE_WEBHOOK_SECRET);
      if (!check.valid) {
        return new Response(JSON.stringify({ ok: false, error: check.reason }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const event = JSON.parse(rawBody);
      const existing = await env.DB.prepare('SELECT event_id FROM stripe_events WHERE event_id = ?1')
        .bind(event.id).first();
      if (existing) {
        return new Response(JSON.stringify({ received: true, duplicate: true }), {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      await env.DB.prepare('INSERT INTO stripe_events (event_id, type) VALUES (?1, ?2)')
        .bind(event.id, event.type).run();

      const obj = event.data?.object || {};
      if (event.type === 'checkout.session.completed') {
        const email = (obj.customer_details?.email || obj.customer_email || '').toLowerCase();
        const stripeCustId = obj.customer || null;
        if (email && stripeCustId) {
          await env.DB.prepare(
            "UPDATE customers SET stripe_customer_id = COALESCE(stripe_customer_id, ?1), updated_at = datetime('now') WHERE email = ?2"
          ).bind(stripeCustId, email).run();
        }
        if (obj.id) {
          await env.DB.prepare(
            "UPDATE orders SET estado = 'paid', updated_at = datetime('now') WHERE checkout_session_id = ?1"
          ).bind(obj.id).run();
        }
        const custRow = stripeCustId
          ? await env.DB.prepare('SELECT id FROM customers WHERE stripe_customer_id = ?1').bind(stripeCustId).first()
          : null;
        if (obj.subscription && custRow) {
          const plan = obj.metadata?.plan || 'basico';
          await env.DB.prepare(
            "INSERT INTO subscriptions (stripe_subscription_id, customer_id, plan, estado, cancel_at_period_end) " +
            "VALUES (?1, ?2, ?3, 'active', 0) " +
            "ON CONFLICT(stripe_subscription_id) DO UPDATE SET estado = 'active', updated_at = datetime('now')"
          ).bind(obj.subscription, custRow.id, plan).run();

    if (url.pathname.startsWith("/api/")) {
        return Response.json({ ok: false, error: "not_found" }, { status: 404 });
      }

      if (env?.ASSETS && typeof env.ASSETS.fetch === "function") {
        return await env.ASSETS.fetch(request);
      }

      
    // --- Stripe Checkout, Webhook y Customer Portal ---
    if (request.method === 'POST' && url.pathname === '/api/checkout') {
      if (!hasStripeConfig(env)) {
        return new Response(JSON.stringify({ ok: false, error: 'stripe_not_configured' }), {
          status: 503,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const body = await request.json().catch(() => null);
      const plan = body?.plan;
      const nombre = String(body?.nombre || '').trim();
      const email = String(body?.email || '').trim().toLowerCase();
      const telefono = String(body?.telefono || '').trim();
      const zona = String(body?.zona || '').trim();
      const aceptacionTerminos = body?.aceptacionTerminos === true;
      const aceptacionRenovacion = body?.aceptacionRenovacion === true;

      if (plan !== 'basico' && plan !== 'intermedio') {
        return new Response(JSON.stringify({ ok: false, error: 'invalid_plan' }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      if (!nombre || !email || !telefono || !zona || !aceptacionTerminos || !aceptacionRenovacion) {
        return new Response(JSON.stringify({ ok: false, error: 'missing_required_fields_or_consent' }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }

      const catalog = preciosMod.PRECIOS || preciosMod.PLANES || preciosMod.default || {};
      const planCfg = catalog?.[plan];
      const importeCent = planCfg?.importeCent ?? planCfg?.importe_cent;
      if (!Number.isInteger(importeCent) || importeCent <= 0) {
        return new Response(JSON.stringify({ ok: false, error: 'price_catalog_missing' }), {
          status: 500,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }

      const priceId = plan === 'basico' ? env.STRIPE_PRICE_BASICO : env.STRIPE_PRICE_INTERMEDIO;
      const orderCode =
        'SL-' +
        new Date().toISOString().slice(0, 10).replace(/-/g, '') +
        '-' +
        crypto.randomUUID().slice(0, 6).toUpperCase();

      // No sobrescribir datos de un cliente existente antes de confirmar el pago
      await env.DB.prepare(
        "INSERT OR IGNORE INTO customers (email, nombre, telefono, zona, updated_at) VALUES (?1, ?2, ?3, ?4, datetime('now'))"
      ).bind(email, nombre, telefono, zona).run();

      const cust = await env.DB.prepare('SELECT id, stripe_customer_id FROM customers WHERE email = ?1')
        .bind(email).first();

      const session = await stripeRequest(env.STRIPE_SECRET_KEY, '/checkout/sessions', {
        mode: 'subscription',
        locale: 'es',
        billing_address_collection: 'auto',
        customer_email: cust?.stripe_customer_id ? undefined : email,
        customer: cust?.stripe_customer_id || undefined,
        success_url: 'https://securllave.com/gracias-compra?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: 'https://securllave.com/#planes',
        line_items: [{ price: priceId, quantity: 1 }],
        metadata: { plan, nombre, telefono, zona, order_code: orderCode },
        subscription_data: { metadata: { plan, order_code: orderCode } },
      });

      await env.DB.prepare(
        "INSERT INTO orders (order_code, checkout_session_id, customer_id, plan, importe_cent, moneda, estado) " +
        "VALUES (?1, ?2, ?3, ?4, ?5, 'eur', 'pending')"
      ).bind(orderCode, session.id, cust.id, plan, importeCent).run();

      return new Response(JSON.stringify({ url: session.url, order_code: orderCode }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    if (request.method === 'POST' && url.pathname === '/api/stripe/webhook') {
      const rawBody = await request.text();
      const sigHeader = request.headers.get('Stripe-Signature') || request.headers.get('stripe-signature') || '';
      const check = await verifyStripeWebhookSignature(rawBody, sigHeader, env.STRIPE_WEBHOOK_SECRET);
      if (!check.valid) {
        return new Response(JSON.stringify({ ok: false, error: check.reason }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const event = JSON.parse(rawBody);
      const existing = await env.DB.prepare('SELECT event_id FROM stripe_events WHERE event_id = ?1')
        .bind(event.id).first();
      if (existing) {
        return new Response(JSON.stringify({ received: true, duplicate: true }), {
          status: 200,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }

      const obj = event.data?.object || {};
      if (event.type === 'checkout.session.completed') {
        if (obj.payment_status !== 'paid') {
          return new Response(JSON.stringify({ received: true, ignored: 'payment_not_paid' }), {
            status: 200,
            headers: { 'content-type': 'application/json; charset=utf-8' },
          });
        }
        const email = (obj.customer_details?.email || obj.customer_email || '').toLowerCase();
        const stripeCustId = obj.customer || null;
        const meta = obj.metadata || {};
        if (email && stripeCustId) {
          await env.DB.prepare(
            "UPDATE customers SET stripe_customer_id = COALESCE(stripe_customer_id, ?1), " +
            "nombre = COALESCE(NULLIF(?2, ''), nombre), telefono = COALESCE(NULLIF(?3, ''), telefono), " +
            "zona = COALESCE(NULLIF(?4, ''), zona), updated_at = datetime('now') WHERE email = ?5"
          ).bind(stripeCustId, meta.nombre || '', meta.telefono || '', meta.zona || '', email).run();
        }
        if (obj.id) {
          await env.DB.prepare(
            "UPDATE orders SET estado = 'paid', updated_at = datetime('now') WHERE checkout_session_id = ?1"
          ).bind(obj.id).run();
        }
        const custRow = stripeCustId
          ? await env.DB.prepare('SELECT id FROM customers WHERE stripe_customer_id = ?1').bind(stripeCustId).first()
          : null;
        if (obj.subscription && custRow) {
          const plan = meta.plan || 'basico';
          await env.DB.prepare(
            "INSERT INTO subscriptions (stripe_subscription_id, customer_id, plan, estado, cancel_at_period_end) " +
            "VALUES (?1, ?2, ?3, 'active', 0) " +
            "ON CONFLICT(stripe_subscription_id) DO UPDATE SET estado = 'active', updated_at = datetime('now')"
          ).bind(obj.subscription, custRow.id, plan).run();
        }
      } else if (event.type === 'invoice.paid' && obj.subscription) {
        await env.DB.prepare(
          "UPDATE subscriptions SET estado = 'active', updated_at = datetime('now') WHERE stripe_subscription_id = ?1"
        ).bind(obj.subscription).run();
      } else if (event.type === 'invoice.payment_failed' && obj.customer) {
        await env.DB.prepare(
          "UPDATE subscriptions SET estado = 'past_due', updated_at = datetime('now') " +
          "WHERE customer_id IN (SELECT id FROM customers WHERE stripe_customer_id = ?1)"
        ).bind(obj.customer).run();
      } else if ((event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') && obj.id) {
        const status = event.type === 'customer.subscription.deleted' ? 'canceled' : (obj.status || 'active');
        const cancelAtEnd = obj.cancel_at_period_end ? 1 : 0;
        const pStart = obj.current_period_start ? new Date(obj.current_period_start * 1000).toISOString() : null;
        const pEnd = obj.current_period_end ? new Date(obj.current_period_end * 1000).toISOString() : null;
        await env.DB.prepare(
          "UPDATE subscriptions SET estado = ?1, periodo_inicio = COALESCE(?2, periodo_inicio), " +
          "periodo_fin = COALESCE(?3, periodo_fin), cancel_at_period_end = ?4, updated_at = datetime('now') " +
          "WHERE stripe_subscription_id = ?5"
        ).bind(status, pStart, pEnd, cancelAtEnd, obj.id).run();
      }

      // Registrar idempotencia solo tras procesar correctamente
      await env.DB.prepare(
        "INSERT OR IGNORE INTO stripe_events (event_id, type) VALUES (?1, ?2)"
      ).bind(event.id, event.type).run();

      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    if (request.method === 'POST' && url.pathname === '/api/portal') {
      if (!env?.STRIPE_SECRET_KEY) {
        return new Response(JSON.stringify({ ok: false, error: 'stripe_not_configured' }), {
          status: 503,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const body = await request.json().catch(() => null);
      const sessionId = String(body?.session_id || '').trim();
      if (!sessionId) {
        return new Response(JSON.stringify({ ok: false, error: 'session_id_required' }), {
          status: 400,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const row = await env.DB.prepare(
        "SELECT c.stripe_customer_id FROM orders o JOIN customers c ON c.id = o.customer_id " +
        "WHERE o.checkout_session_id = ?1 AND o.estado = 'paid'"
      ).bind(sessionId).first();
      if (!row?.stripe_customer_id) {
        return new Response(JSON.stringify({ ok: false, error: 'session_not_verified' }), {
          status: 404,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const portal = await stripeRequest(env.STRIPE_SECRET_KEY, '/billing_portal/sessions', {
        customer: row.stripe_customer_id,
        return_url: env.STRIPE_PORTAL_RETURN_URL || 'https://securllave.com/',
      });
      return new Response(JSON.stringify({ url: portal.url }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    return new Response("Not Found", { status: 404 });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(JSON.stringify({
        message: "worker_unhandled_error",
        method: request.method,
        path: url.pathname,
        error: message,
      }));
      
    
        }
      } else if (event.type === 'invoice.paid' && obj.subscription) {
        await env.DB.prepare(
          "UPDATE subscriptions SET estado = 'active', updated_at = datetime('now') WHERE stripe_subscription_id = ?1"
        ).bind(obj.subscription).run();
      } else if (event.type === 'invoice.payment_failed' && obj.customer) {
        await env.DB.prepare(
          "UPDATE subscriptions SET estado = 'past_due', updated_at = datetime('now') " +
          "WHERE customer_id IN (SELECT id FROM customers WHERE stripe_customer_id = ?1)"
        ).bind(obj.customer).run();
      } else if ((event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') && obj.id) {
        const status = event.type === 'customer.subscription.deleted' ? 'canceled' : (obj.status || 'active');
        const cancelAtEnd = obj.cancel_at_period_end ? 1 : 0;
        const pStart = obj.current_period_start ? new Date(obj.current_period_start * 1000).toISOString() : null;
        const pEnd = obj.current_period_end ? new Date(obj.current_period_end * 1000).toISOString() : null;
        await env.DB.prepare(
          "UPDATE subscriptions SET estado = ?1, periodo_inicio = COALESCE(?2, periodo_inicio), " +
          "periodo_fin = COALESCE(?3, periodo_fin), cancel_at_period_end = ?4, updated_at = datetime('now') " +
          "WHERE stripe_subscription_id = ?5"
        ).bind(status, pStart, pEnd, cancelAtEnd, obj.id).run();
      }

      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    if (request.method === 'POST' && url.pathname === '/api/portal') {
      if (!env?.STRIPE_SECRET_KEY) {
        return new Response(JSON.stringify({ ok: false, error: 'stripe_not_configured' }), {
          status: 503,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const body = await request.json().catch(() => null);
      const email = String(body?.email || '').trim().toLowerCase();
      const sessionId = String(body?.session_id || '').trim();
      let row = null;
      if (sessionId) {
        row = await env.DB.prepare(
          'SELECT c.stripe_customer_id FROM orders o JOIN customers c ON c.id = o.customer_id WHERE o.checkout_session_id = ?1'
        ).bind(sessionId).first();
      } else if (email) {
        row = await env.DB.prepare('SELECT stripe_customer_id FROM customers WHERE email = ?1')
          .bind(email).first();
      }
      if (!row?.stripe_customer_id) {
        return new Response(JSON.stringify({ ok: false, error: 'customer_not_found' }), {
          status: 404,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        });
      }
      const portal = await stripeRequest(env.STRIPE_SECRET_KEY, '/billing_portal/sessions', {
        customer: row.stripe_customer_id,
        return_url: env.STRIPE_PORTAL_RETURN_URL || 'https://securllave.com/',
      });
      return new Response(JSON.stringify({ url: portal.url }), {
        status: 200,
        headers: { 'content-type': 'application/json; charset=utf-8' },
      });
    }

    return Response.json({ ok: false, error: "internal_error" }, { status: 500 });
    }
  },
};
