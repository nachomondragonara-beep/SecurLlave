# SecurLlave

Web y backend serverless de **SecurLlave** (`securllave.com`, `securllave.es`, `securllave.app`) desplegados íntegramente en **Cloudflare Workers + Workers Static Assets**, **Cloudflare D1** y **Cloudflare R2** (jurisdicción Unión Europea `eu`).

- `index.html` — custodia física segura de llaves en Madrid con protocolo en 5 Capas (Zero-Address, sobre precintado `VOID` firmado y entrega en Punto Neutral con PIN 2FA)
- `aviso-legal.html`, `terminos.html`, `privacidad.html` y `cookies.html` — textos legales (diciembre 2026)
- `js/cookies.js` — aviso de cookies conforme a la Guía AEPD; las tipografías de Google no se piden hasta que se aceptan
- `src/worker.mjs` + `cloudflare.config.ts` — Worker de Cloudflare con Static Assets (`dist/`), `/api/forms`, `/api/whatsapp` y `/api/health`
- **Formularios (`custodia` y `contacto`)**: doble envío en paralelo a Cloudflare (`/api/forms` → tabla `form_submissions` en D1 UE + adjuntos opcionales en R2 UE) y al webhook de Google Apps Script (`tipo: "lead"`)
- **WhatsApp**: cada botón abre un chat con saludo y `(origen: ...)`. El número público está en `lib/whatsapp/phone.mjs` (o en `WHATSAPP_PUBLIC_NUMBER` al compilar `dist/`). El asistente responde en `/api/whatsapp` guardando sesiones en Cloudflare D1 (`whatsapp_sessions`, UE). Guía paso a paso en `docs/WHATSAPP_SETUP.md`
