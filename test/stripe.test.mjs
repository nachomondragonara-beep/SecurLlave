import test from 'node:test';
import assert from 'node:assert/strict';
import { encodeForm, hasStripeConfig, verifyStripeWebhookSignature } from '../lib/stripe.mjs';
import worker from '../worker/index.mjs';

function createMemoryDb() {
  const customers = new Map();
  const orders = new Map();
  const subscriptions = new Map();
  const events = new Map();
  let seq = 1;

  return {
    _state: { customers, orders, subscriptions, events },
    prepare(sql) {
      return {
        _sql: sql,
        _params: [],
        bind(...args) {
          this._params = args;
          return this;
        },
        async first() {
          const p = this._params;
          if (sql.includes('FROM customers WHERE email')) {
            return customers.get(p[0]) || null;
          }
          if (sql.includes('FROM customers WHERE stripe_customer_id')) {
            return [...customers.values()].find((c) => c.stripe_customer_id === p[0]) || null;
          }
          if (sql.includes('FROM stripe_events WHERE event_id')) {
            return events.has(p[0]) ? { event_id: p[0] } : null;
          }
          if (sql.includes('FROM orders o JOIN customers c')) {
            const o = orders.get(p[0]);
            if (!o || o.estado !== 'paid') return null;
            const c = [...customers.values()].find((x) => x.id === o.customer_id);
            return c ? { stripe_customer_id: c.stripe_customer_id } : null;
          }
          return null;
        },
        async run() {
          const p = this._params;
          if (sql.includes('INSERT OR IGNORE INTO customers')) {
            if (!customers.has(p[0])) {
              customers.set(p[0], {
                id: seq++,
                email: p[0],
                nombre: p[1],
                telefono: p[2],
                zona: p[3],
                stripe_customer_id: null,
              });
            }
          } else if (sql.includes('INSERT INTO orders') || sql.includes('INSERT OR IGNORE INTO orders')) {
            orders.set(p[1], {
              order_code: p[0],
              checkout_session_id: p[1],
              customer_id: p[2],
              plan: p[3],
              importe_cent: p[4],
              estado: 'pending',
            });
          } else if (sql.includes('UPDATE customers SET stripe_customer_id')) {
            const stripeCustId = p[0];
            const emailArg = [...p].reverse().find((v) => typeof v === 'string' && v.includes('@'));
            const c = emailArg ? customers.get(emailArg) : null;
            if (c) c.stripe_customer_id = c.stripe_customer_id || stripeCustId;
          } else if (sql.includes("estado = 'paid'")) {
            const sessionId = p.find((v) => typeof v === 'string' && v.startsWith('cs_')) || p[0];
            const o = orders.get(sessionId);
            if (o) o.estado = 'paid';
          } else if (sql.includes('subscriptions')) {
            subscriptions.set(p[0], {
              stripe_subscription_id: p[0],
              customer_id: p[1],
              plan: p[2],
              estado: 'active',
            });
          } else if (sql.includes('stripe_events')) {
            events.set(p[0], { event_id: p[0], type: p[1] });
          }
          return { success: true };
        },
      };
    },
  };
}

test('encodeForm serializa arrays y objetos anidados para Stripe', () => {
  const out = encodeForm({
    mode: 'subscription',
    line_items: [{ price: 'price_1UnwUYFTl1myZYiKEWd0zCAx', quantity: 1 }],
    metadata: { plan: 'basico', order_code: 'SL-2026-001' },
  });
  assert.match(out, /line_items%5B0%5D%5Bprice%5D=price_1UnwUYFTl1myZYiKEWd0zCAx/);
  assert.match(out, /line_items%5B0%5D%5Bquantity%5D=1/);
  assert.match(out, /metadata%5Bplan%5D=basico/);
});

test('hasStripeConfig devuelve false sin secretos o precios', () => {
  assert.equal(hasStripeConfig({}), false);
  assert.equal(
    hasStripeConfig({
      STRIPE_SECRET_KEY: 'sk_test_123',
      STRIPE_PRICE_BASICO: 'price_1',
      STRIPE_PRICE_INTERMEDIO: 'price_2',
    }),
    true
  );
});

test('verifyStripeWebhookSignature valida HMAC-SHA256 y rechaza firma inválida', async () => {
  const secret = 'whsec_test_secret';
  const payload = JSON.stringify({ id: 'evt_test_1', type: 'checkout.session.completed' });
  const nowSec = Math.floor(Date.now() / 1000);

  const bad = await verifyStripeWebhookSignature(payload, 't=1,v1=deadbeef', secret, 300, nowSec);
  assert.equal(bad.valid, false);

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${nowSec}.${payload}`));
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const ok = await verifyStripeWebhookSignature(payload, `t=${nowSec},v1=${hex}`, secret, 300, nowSec);
  assert.equal(ok.valid, true);
});

test('worker fetch enruta /api/checkout, /api/stripe/webhook y /api/portal sin 404', async () => {
  const db = createMemoryDb();
  const secret = 'whsec_test_secret';
  const env = {
    DB: db,
    STRIPE_SECRET_KEY: 'sk_test_123',
    STRIPE_WEBHOOK_SECRET: secret,
    STRIPE_PRICE_BASICO: 'price_basico',
    STRIPE_PRICE_INTERMEDIO: 'price_intermedio',
  };

  const origFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes('/checkout/sessions')) {
      return new Response(
        JSON.stringify({ id: 'cs_test_1', url: 'https://checkout.stripe.com/c/pay/cs_test_1' }),
        { status: 200 }
      );
    }
    if (String(url).includes('/billing_portal/sessions')) {
      return new Response(
        JSON.stringify({ url: 'https://billing.stripe.com/p/session/test' }),
        { status: 200 }
      );
    }
    return origFetch(url);
  };

  try {
    const checkoutRes = await worker.fetch(
      new Request('https://securllave.com/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          plan: 'basico',
          nombre: 'Ana',
          email: 'ana@example.com',
          telefono: '+34747010921',
          zona: 'Madrid',
          aceptacionTerminos: true,
          aceptacionRenovacion: true,
        }),
      }),
      env
    );
    assert.notEqual(checkoutRes.status, 404);
    assert.equal(checkoutRes.status, 200);

    const payload = JSON.stringify({
      id: 'evt_paid_1',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_test_1',
          payment_status: 'paid',
          customer: 'cus_123',
          subscription: 'sub_123',
          customer_details: { email: 'ana@example.com' },
          metadata: { plan: 'basico' },
        },
      },
    });
    const nowSec = Math.floor(Date.now() / 1000);
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${nowSec}.${payload}`));
    const hex = Array.from(new Uint8Array(sig))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    const badWh = await worker.fetch(
      new Request('https://securllave.com/api/stripe/webhook', {
        method: 'POST',
        headers: { 'Stripe-Signature': 't=1,v1=bad' },
        body: payload,
      }),
      env
    );
    assert.equal(badWh.status, 400);

    const okWh = await worker.fetch(
      new Request('https://securllave.com/api/stripe/webhook', {
        method: 'POST',
        headers: { 'Stripe-Signature': `t=${nowSec},v1=${hex}` },
        body: payload,
      }),
      env
    );
    assert.equal(okWh.status, 200);

    const dupWh = await worker.fetch(
      new Request('https://securllave.com/api/stripe/webhook', {
        method: 'POST',
        headers: { 'Stripe-Signature': `t=${nowSec},v1=${hex}` },
        body: payload,
      }),
      env
    );
    const dupJson = await dupWh.json();
    assert.equal(dupJson.duplicate, true);

    const portalRes = await worker.fetch(
      new Request('https://securllave.com/api/portal', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ session_id: 'cs_test_1' }),
      }),
      env
    );
    assert.notEqual(portalRes.status, 404);
    assert.equal(portalRes.status, 200);
  } finally {
    globalThis.fetch = origFetch;
  }
});
