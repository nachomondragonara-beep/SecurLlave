# SecurLlave

Web y Worker serverless de **SecurLlave** (`securllave.com`, `securllave.es`, `securllave.app`), alojados en **Cloudflare Workers + Workers Static Assets** con **Cloudflare D1** y **Cloudflare R2** en la Unión Europea (`eu`).

El sitio no se publica desde la raíz: el paso de build (`npm ci && npm test && node scripts/publish.mjs`) valida la suite de tests, hornea los tokens de precios (`__P_*`) y teléfono (`__WA_*`) y genera la carpeta `dist/` que sirve el Worker definido en `wrangler.jsonc` (`worker/index.mjs`).

- `index.html` — custodia física segura de llaves en Madrid (modelo **Guarda Llaves Puro** en 5 Capas: Zero-Address, sobre precintado `VOID` firmado y entrega en Punto Neutral con PIN 2FA)
- `gracias.html`, `aviso-legal.html`, `terminos.html`, `privacidad.html` y `cookies.html` — página de confirmación y textos legales RGPD/LSSI-CE/AEPD
- `js/cookies.js` — gestión de consentimiento en `localStorage`; las tipografías de Google no se solicitan hasta aceptación explícita
- `worker/index.mjs` + `wrangler.jsonc` — Worker `securllave`: redirección `301` de `www`, formularios `POST /api/forms` (D1 `form_submissions` + R2 `securllave-uploads`), webhook `GET/POST /api/whatsapp` (sesiones en D1 `whatsapp_sessions`), `GET /api/health` y estáticos `dist/`
- **Formularios (`custodia` y `contacto`)**: doble envío a `/api/forms` (Cloudflare D1 UE) y al webhook de Google Apps Script (`tipo: "lead"`), con fallback en servidor y redirección `303` a `/gracias` cuando el navegador no ejecuta JavaScript
- **WhatsApp**: enlaces `wa.me` con saludo y `(origen: ...)` generados desde `lib/whatsapp/phone.mjs` (o `WHATSAPP_PUBLIC_NUMBER` en build). El asistente `/api/whatsapp` responde `503 whatsapp_not_configured` hasta cargar los secretos de Meta en Cloudflare (`docs/WHATSAPP_SETUP.md`)
