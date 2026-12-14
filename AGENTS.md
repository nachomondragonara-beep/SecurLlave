# AGENTS.md — Guía del repositorio SecurLlave

Contexto técnico y operativo de **SecurLlave** (`securllave.com`, `.es`, `.app`), plataforma de cerrajería de urgencia con precio cerrado y custodia de llaves en Madrid.

## 1. Stack técnico
- **Frontend estático sin framework**: HTML5, CSS vanilla (`css/site.css`) y JS vanilla sin bundler de cliente (`js/site.js` y `js/cookies.js` en ES5 IIFE; `js/alta-cerrajero.js` y `js/alta-validate.js` en ES Modules nativos).
- **Privacidad / RGPD**: sin analítica ni cookies publicitarias. `js/cookies.js` guarda el consentimiento en `localStorage` y bloquea la carga de Google Fonts hasta aceptación explícita.
- **Backend serverless**: Netlify Functions v2 (`@netlify/functions`, TypeScript `.mts` empaquetado con `esbuild`) en `netlify/functions/whatsapp.mts` (`GET/POST /api/whatsapp`).
- **Estado serverless**: `@netlify/blobs` (store `whatsapp-triage` en producción, región `eu-central-1`, consistencia `strong`) para sesiones del asistente de WhatsApp.
- **Runtime, scripts y tests**: Node.js ESM (`"type": "module"`, archivos `.mjs`), runner nativo `node --test` y `@resvg/resvg-js` para rasterizar SVGs a PNG.
- **Fuentes únicas de verdad (tokens `__P_*` y `__WA_*`)**: tarifas/IVA en `lib/precios.mjs` y teléfono público en `lib/whatsapp/phone.mjs`. **No edites a mano** `js/precios-public.js` ni `js/whatsapp-number.js` (son autogenerados).

## 2. Estructura de carpetas y archivos clave
```text
├── *.html                 # Páginas: index, cerrajeros, alta-cerrajero (noindex), gracias y 4 textos legales
├── _redirects             # Rewrites 200 en Netlify para URLs limpias sin .html (/cerrajeros, /alta-cerrajero…)
├── netlify.toml           # Configuración de build (dist/) y bundler de funciones (esbuild)
├── css/site.css           # Hoja de estilos global única
├── js/                    # Scripts de cliente + whatsapp-number.js y precios-public.js (generados)
├── lib/
│   ├── precios.mjs        # Tarifas cerradas (IVA 21 % inc.), tramos horarios y reemplazo de tokens __P_*
│   └── whatsapp/          # Lógica del bot: handler, flow, webhook, messages, phone y time (Europe/Madrid)
├── netlify/functions/
│   └── whatsapp.mts       # Punto de entrada serverless para /api/whatsapp
├── scripts/
│   ├── sync-whatsapp-number.mjs  # Sincroniza lib/{precios,whatsapp/phone}.mjs -> js/*
│   ├── publish.mjs               # Construye dist/ y hornea tokens __WA_* y __P_* en HTML/JS
│   └── render-whatsapp-images.mjs # Convierte img/whatsapp/{puertas,cerraduras}.svg a .png
├── assets/ & img/whatsapp/# Favicon, imagen OG y esquemas visuales enviados por el bot de WhatsApp
├── test/                  # Tests (whatsapp.test.mjs, alta-cerrajero.test.mjs), harness y simulate.mjs
└── docs/                  # Guías operativas: ALTA_CERRAJERO.md y WHATSAPP_SETUP.md
```

## 3. Formularios e integraciones activas

### A. Netlify Forms + Doble envío a Google Sheets
Todos los formularios usan `data-netlify="true"`, honeypot `bot-field` y envían en paralelo al webhook de Google Apps Script y por `POST /` a Netlify Forms (el envío se da por bueno si cualquiera de los dos responde OK):
1. **`contacto`** (`index.html`, gestionado por `js/site.js`): consultas generales (`canal: "Web Contacto"`).
2. **`custodia`** (`index.html`, gestionado por `js/site.js`): lista de espera de custodia (`canal: "Web Custodia"`).
3. **`alta-cerrajero`** (`alta-cerrajero.html`, gestionado por `js/alta-cerrajero.js`): wizard de 7 pasos que reemplaza al antiguo formulario `cerrajero`. Valida NIF/CIF, móvil español, tarifas y adjuntos opcionales (`doc_alta`, `doc_seguro`, `doc_foto`: PDF/JPG/PNG/WEBP, máx. 2 MB/archivo y 6 MB total en cliente; límite 8 MB en Netlify). Si hay archivos envía `multipart/form-data` a Netlify Forms; los binarios quedan solo en Netlify y a Sheets viaja el resumen con nombres de archivo (`canal: "Web Alta cerrajero"`, `pestana: "Cerrajeros"`). Soporta modo test con `?prueba=1` (`marca: "TEST"`).

### B. Webhook a Google Sheets (Google Apps Script)
- **Contrato**: `POST` JSON con `Content-Type: text/plain;charset=utf-8` (`mode: "no-cors"` en navegador) y `tipo: "lead"` para mantener retrocompatibilidad en `doPost`.
- **URL activa**: definida en `js/site.js`, `js/alta-cerrajero.js` y `lib/whatsapp/webhook.mjs` (`DEFAULT_SHEETS_WEBHOOK`; sobreescribible en backend con la variable `APPS_SCRIPT_WEBHOOK`).

### C. WhatsApp (Enlaces directos + Cloud API Bot)
- **Botones web (`wa.me`)**: abren chat al número público con saludo contextual y etiqueta `(origen: ...)`.
- **Asistente `/api/whatsapp`**: verifica webhook de Meta (`GET` con `WHATSAPP_VERIFY_TOKEN`) y firma HMAC-SHA256 (`POST` con `WHATSAPP_APP_SECRET`). Ejecuta triaje de urgencia (zona, incidencia, tipo de puerta, fotos, horario y nombre), calcula precio cerrado según hora de Madrid, guarda sesión en Netlify Blobs y se pausa si el cliente escribe `"persona"`/`"humano"` o si detecta eco manual (`message_echoes`). Al terminar o pausar, registra el lead en Google Sheets (`canal: "WhatsApp bot"`) y avisa opcionalmente a `OPERATOR_WA_NUMBER` vía Graph API (`v22.0` por defecto). Sin variables configuradas devuelve `503 whatsapp_not_configured` sin romper la web.

## 4. Comandos locales
- `npm install` — Instala dependencias (`@netlify/blobs`, `@netlify/functions`, `@resvg/resvg-js`).
- `npm test` — Sincroniza `js/whatsapp-number.js` y `js/precios-public.js` y ejecuta los tests (`whatsapp` y `alta-cerrajero`). **Ejecútalo siempre tras editar tarifas o teléfono.**
- `npm run simulate` — Simula en terminal un flujo completo del bot de WhatsApp sin conectar con Meta.
- `node scripts/publish.mjs` — Genera `dist/` con los tokens `__WA_*` y `__P_*` horneados en estático.
- `npm run render:whatsapp` — Regenera los PNG de `img/whatsapp/` desde SVG (requiere tipografía `Inter` local).
- **Servidor local**: sirve la raíz con cualquier servidor estático (tras `npm test`, `js/site.js` resuelve los tokens `__WA_*`/`__P_*` en cliente) o usa `npx netlify dev` para probar también `/api/whatsapp` y `_redirects`.

## 5. Flujo de despliegue (Netlify)
- **Fuente**: GitHub (`nachomondragonara-beep/SecurLlave`, rama `main` para producción y Deploy Previews en PRs).
- **Build real (`netlify.toml`)**: aunque `README.md` menciona publicación directa desde la raíz, Netlify ejecuta `npm test && node scripts/publish.mjs` y publica el directorio **`dist/`**. Si un test falla, el despliegue se cancela.
- **Horneado de tokens**: `scripts/publish.mjs` copia HTML, `css/`, `js/`, `assets/`, `img/`, `robots.txt`, `sitemap.xml` y `_redirects` a `dist/`, sustituyendo `__WA_*` y `__P_*` (omite `js/site.js` y `js/precios-public.js` para no romper las claves JS). Si `WHATSAPP_PUBLIC_NUMBER` está definida en Netlify (ámbitos *Builds* y *Functions*), prevalece sobre `lib/whatsapp/phone.mjs`.
- **Variables en Netlify**: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `OPERATOR_WA_NUMBER` y opcionales `WHATSAPP_PUBLIC_NUMBER`, `WHATSAPP_GRAPH_VERSION`, `APPS_SCRIPT_WEBHOOK`. Todo cambio de variables requiere lanzar un nuevo deploy para surtir efecto.
