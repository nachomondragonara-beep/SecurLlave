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

      if (url.pathname.startsWith("/api/")) {
        return Response.json({ ok: false, error: "not_found" }, { status: 404 });
      }

      if (env?.ASSETS && typeof env.ASSETS.fetch === "function") {
        return await env.ASSETS.fetch(request);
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
      return Response.json({ ok: false, error: "internal_error" }, { status: 500 });
    }
  },
};
