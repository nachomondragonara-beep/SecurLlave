# AGENTS.md — Guía del repositorio y arquitectura de SecurLlave

Contexto técnico, comercial y de despliegue de **SecurLlave** (`securllave.com`, `.es`, `.app`), servicio de **custodia física segura de llaves en Madrid** (**Guarda Llaves Puro** con protocolo **Zero-Address**), alojado en **Cloudflare Workers + Workers Static Assets** con **D1** y **R2** en la Unión Europea (`eu`) y **GitHub como única fuente de verdad**.

---

## 1. Modelo comercial vigente y guardas públicas
- **100 % Guarda Llaves Puro (cero cerrajería pública):** la web pública ofrece exclusivamente custodia física anual de llaves en Madrid con protocolo de 5 Capas (Zero-Address sin pedir calle ni portal, sobre opaco `VOID` con firma cruzada, código anónimo `X.X.X`, bases separadas y entrega en Punto Neutral con Palabra Clave + PIN 2FA).
- **Planes y tarifas (`lib/precios.mjs`, IVA 21 % incluido):**
  - **Plan Básico:** `7 €/año` (1 llave, 12 meses + recogida inicial en Punto Neutral).
  - **Plan Intermedio:** `23 €/año` (2 a 5 llaves, 12 meses + recogida inicial y entregas autorizadas con PIN 2FA).
  - **Plan Empresa:** `A medida` (aseguradoras, alquiler temporal, renting de flotas y grandes tenedores).
  - **Envío urgente bajo demanda:** `24,90 € / uso` (IVA incluido).
- **Rutas antiguas retiradas:** `cerrajeros.html`, `alta-cerrajero.html`, `js/alta-cerrajero.js` y `js/alta-validate.js` no se copian a `dist/`, no aparecen en `sitemap.xml`, tienen `Disallow` en `robots.txt` y redirigen con `301` a `/` mediante `_redirects`. Ningún HTML publicado en `dist/` ni `js/site.js` puede contener `/cerraj|apertura|bomb[ií]n|fresad|duplicad/i` (verificado por test).

---

## 2. Stack técnico
- **Frontend estático sin framework:** HTML5, CSS vanilla (`css/site.css`, paleta diurna «Confianza Diurna + Rigor Técnico») y JS vanilla sin bundler de cliente (`js/site.js` y `js/cookies.js` en ES5 IIFE).
- **Privacidad / RGPD (Guía AEPD):** sin analítica ni cookies publicitarias. `js/cookies.js` guarda la preferencia en `localStorage` (`securllave_cookie_consent`) y bloquea Google Fonts hasta aceptación explícita.
- **Hosting y backend serverless:** **Cloudflare Workers + Workers Static Assets** configurados en `wrangler.jsonc` (`compatibility_date: "2026-12-14"`, `nodejs_compat`, `html_handling: "auto-trailing-slash"`, `run_worker_first: ["/api/*"]`, observabilidad activa), con punto de entrada legible en `worker/index.mjs`.
- **Persistencia en la Unión Europea:**
  - **Cloudflare D1 (`DB`):** base de datos `securllave-db` (`3cdb5282-74cc-40a7-bcd2-1b55a010ee36`, UE), esquema idempotente en `migrations/0001_init.sql` (`form_submissions` y `whatsapp_sessions`).
  - **Cloudflare R2 (`UPLOADS`):** bucket `securllave-uploads` (`jurisdiction: "eu"`) para adjuntos opcionales `multipart/form-data`.
- **Fuentes únicas de verdad (tokens `__P_*` y `__WA_*`):** tarifas/IVA en `lib/precios.mjs` y teléfono público (`34633654734`) en `lib/whatsapp/phone.mjs`. **Nunca edites a mano** `js/precios-public.js` ni `js/whatsapp-number.js` (son autogenerados por `scripts/sync-whatsapp-number.mjs`).

---

## 3. Estructura de carpetas y archivos clave
```text
├── wrangler.jsonc         # Configuración única del Worker «securllave», ASSETS (./dist), D1 (DB), R2 (UPLOADS) y rutas
├── worker/
│   └── index.mjs          # Entrypoint del Worker (301 www -> apex, /api/forms, /api/whatsapp, /api/health y ASSETS)
├── migrations/
│   └── 0001_init.sql      # Esquema SQLite idempotente de D1 (form_submissions y whatsapp_sessions)
├── index.html             # Landing Guarda Llaves Puro (12 secciones, hero en animación SVG inline con js/hero-animation.js, medios M-01..M-06 y formularios custodia/contacto)
├── gracias.html           # Confirmación post-formulario (noindex)
├── aviso-legal.html       # LSSI-CE (Ignacio Mondragón Ara, NIF 51195804N, Madrid)
├── terminos.html          # Condiciones de custodia anual, Punto Neutral, PIN 2FA y desistimiento 14 días
├── privacidad.html        # RGPD/LOPDGDD 2.ª capa (Zero-Address, Cloudflare Workers Static Assets + D1 UE, Sheets, Meta)
├── cookies.html           # Política de cookies AEPD (localStorage + Google Fonts tras consentimiento)
├── _redirects             # Solo redirecciones 301 de rutas retiradas (/cerrajeros*, /alta-cerrajero* -> /)
├── .assetsignore          # Excluye *.md, .DS_Store, hoja-de-muestra y páginas retiradas al publicar dist/
├── css/site.css           # Hoja de estilos global única
├── js/                    # site.js, cookies.js, hero-animation.js + autogenerados whatsapp-number.js y precios-public.js
├── lib/
│   ├── precios.mjs        # Planes (7 € / 23 € / A medida, envío 24,90 €), IVA 21 % y tokens __P_*
│   ├── forms/handler.mjs  # Recepción serverless POST /api/forms -> D1 + R2 + fallback Google Sheets sin JS
│   ├── storage/d1.mjs     # Adaptador Cloudflare D1 para form_submissions y whatsapp_sessions
│   └── whatsapp/          # Lógica del bot Cloud API reutilizada por el Worker y los tests
├── scripts/
│   ├── sync-whatsapp-number.mjs   # Sincroniza lib/{precios,whatsapp/phone}.mjs -> js/*
│   ├── publish.mjs                # Genera dist/, excluye *.md/páginas retiradas y hornea __WA_* y __P_*
│   └── render-whatsapp-images.mjs # Rasteriza img/whatsapp/{puertas,cerraduras}.svg a .png
├── assets/                # brand/ (logos SVG, favicons/PWA, OG; INSTALACION-WEB.md y hoja-de-muestra excluidos de dist/) y media/
├── test/                  # whatsapp.test.mjs, alta-cerrajero.test.mjs, cloudflare-worker.test.mjs y dist.test.mjs
└── docs/                  # Guías operativas (WHATSAPP_SETUP.md, MEDIA_BRIEF.md, ALTA_CERRAJERO.md)
```

---

## 4. Rutas del Worker e integraciones activas

### A. Formularios en Cloudflare (`POST /api/forms` → D1 + R2) + Google Sheets
Los formularios `custodia` y `contacto` en `index.html` usan `method="POST"`, `action="/api/forms"`, `data-cf-form="true"`, honeypot `bot-field` y regla **Zero-Address** (solo barrio o CP, nunca dirección postal):
- **Con JavaScript (`js/site.js`):** envía en paralelo al webhook de Google Apps Script (`mode: "no-cors"`, `tipo: "lead"`) y a `POST /api/forms` con cabecera `X-Securllave-Client: js`, que persiste el registro en D1 (`form_submissions`) sin duplicar el alta en Google Sheets.
- **Sin JavaScript (navegación HTML nativa):** el Worker guarda el envío en D1, reenvía el JSON `tipo: "lead"` a Google Sheets desde servidor y redirige con `303 See Other` a `/gracias`.
- **Adjuntos (`multipart/form-data`):** si un formulario incluye archivos válidos (PDF/JPG/PNG/WEBP, máx. 2 MB/archivo y 6 MB total), se guardan en R2 (`securllave-uploads`, UE) y sus metadatos quedan referenciados en `files_json` en D1.

### B. WhatsApp (`wa.me` + asistente `GET/POST /api/whatsapp`)
- **Enlaces web (`wa.me`):** abren conversación al número público (`+34 633 654 734`) con saludo y etiqueta `(origen: ...)`.
- **Webhook Cloud API (`/api/whatsapp`):** verifica `GET` (`WHATSAPP_VERIFY_TOKEN`) y firma HMAC-SHA256 en `POST` (`WHATSAPP_APP_SECRET`), persiste sesiones con consistencia fuerte en Cloudflare D1 (`whatsapp_sessions` vía `lib/storage/d1.mjs`), respeta pausa humana (`"persona"`/`"humano"` o `message_echoes`), registra leads en Google Sheets y notifica opcionalmente a `OPERATOR_WA_NUMBER`. Mientras los secretos no estén configurados en el Worker, responde `503` `{ ok: false, error: "whatsapp_not_configured" }` de forma segura.

### C. Redirecciones y salud
- `www.securllave.com/*` redirige con `301` en `worker/index.mjs` a `https://securllave.com/*`.
- `GET /api/health` responde `200` `{ ok: true, service: "securllave", platform: "cloudflare-workers", hasDb, hasUploads }`.
- Las rutas estáticas pasan a `env.ASSETS` (`./dist`). Cloudflare no admite rewrites `200` en `_redirects`: las URLs limpias (`/terminos`, `/privacidad`, `/aviso-legal`, `/cookies`, `/gracias`) las resuelve `html_handling: "auto-trailing-slash"`, y `_redirects` contiene únicamente reglas `301`.

---

## 5. Comandos locales
- `npm ci` — Instalación reproducible desde `package-lock.json`.
- `npm test` — Sincroniza `js/whatsapp-number.js` y `js/precios-public.js` y ejecuta las **27 pruebas** (`whatsapp`, `alta-cerrajero`, `cloudflare-worker` y `dist`).
- `node scripts/publish.mjs` — Compila `dist/` horneando `__WA_*` y `__P_*`, copia `.assetsignore` y excluye documentos `.md` internos y rutas retiradas.
- `npm run build` — Ejecuta `npm test && node scripts/publish.mjs`.
- `npm run simulate` — Simula el asistente de WhatsApp en terminal.

---

## 6. Flujo de despliegue (Cloudflare Workers Builds desde GitHub)
- **Fuente única de verdad:** GitHub (`nachomondragonara-beep/SecurLlave`). **No despliegues a mano con `wrangler deploy` desde local** ni hagas push directo a `main`; trabaja siempre en rama + Pull Request.
- **Conexión automática en Cloudflare** (*Workers & Pages → `securllave` → Settings → Builds*):
  - **Production branch:** `main`
  - **Build command:** `npm ci && npm test && node scripts/publish.mjs`
  - **Deploy command:** `npx wrangler deploy`
  - **Non-production branch / Preview deployments:** activados con `npx wrangler versions upload`
- **Secretos del Worker** (*Workers & Pages → `securllave` → Settings → Variables and Secrets*, nunca en `wrangler.jsonc` ni en Git):
  - `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `OPERATOR_WA_NUMBER`.
  - Opcionales: `WHATSAPP_PUBLIC_NUMBER`, `WHATSAPP_GRAPH_VERSION`, `APPS_SCRIPT_WEBHOOK`.
