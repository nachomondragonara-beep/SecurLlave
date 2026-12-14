# AGENTS.md — Acuerdo Operativo, Flujo de Trabajo y Arquitectura de SecurLlave

Contrato técnico y comercial de lectura obligatoria para cualquier desarrollador o agente IA que trabaje en **SecurLlave** (`securllave.com`, `.es`, `.app`), servicio de **custodia física segura de llaves en Madrid** bajo el modelo **Guarda Llaves Puro** y protocolo **Zero-Address**, desplegado en **Cloudflare** (jurisdicción Unión Europea `eu`).

---

## 1. Fuentes Oficiales de Verdad (`docs/` y código)

Antes de proponer o ejecutar cambios, consulta siempre la documentación canónica del repositorio:

| Documento / Archivo | Responsabilidad |
|---|---|
| `docs/marca.md` | Paleta diurna «Confianza Diurna + Rigor Técnico» (80/20), tipografía RGPD, logotipos vectoriales (`assets/brand/`), favicons/PWA en raíz y fotografía/vídeo documental (`assets/media/`, `M-01` a `M-06`) |
| `docs/catalogo.md` | Oferta Guarda Llaves Puro: **Plan Básico (`7 €/año`)**, **Plan Intermedio (`23 €/año`)**, **Plan Empresa (`A medida`)** y envío urgente (`24,90 €/uso`, IVA 21 % inc.), protocolo en 5 Capas y zonas de Madrid |
| `docs/DECISIONS.md` | Registro ADR: abandono total de cerrajería, protocolo Zero-Address, diseño diurno Clutter + Cuideo, stack sin frameworks/RGPD, migración Netlify → Cloudflare UE y flujo Git por PR |
| `docs/roadmap.md` | Estado actual verificado en producción y hoja de ruta por fases |
| `lib/precios.mjs` | Fuente única de precios, planes e IVA en código (tokens `__P_*`). **Nunca edites a mano `js/precios-public.js`** |
| `lib/whatsapp/phone.mjs` | Fuente única del teléfono/WhatsApp público (`34633654734`, tokens `__WA_*`). **Nunca edites a mano `js/whatsapp-number.js`** |
| `DESIGN.md` / `STATUS.md` | Arquitectura de las 12 secciones de conversión de `index.html` y resumen ejecutivo del estado en vivo |

---

## 2. Flujo de Trabajo Git Obligatorio (Ramas + PR · Prohibido Push Directo a `main`)

Esta regla es **innegociable** para todos los cambios (código, estilos, medios o documentación):

1. **Prohibido trabajar o hacer `git push` directo a `main`:** la rama `main` representa producción en `https://securllave.com` y solo recibe cambios mediante Pull Request revisado.
2. **Crear rama antes de tocar archivos:** parte siempre de `main` actualizado y crea una rama descriptiva:
   - `feat/<descripcion>` — nuevas funcionalidades, marca o medios.
   - `fix/<descripcion>` — correcciones de errores o enlaces.
   - `docs/<descripcion>` — actualizaciones exclusivas de documentación.
3. **Verificación obligatoria antes de cada commit:** ejecuta siempre:
   ```bash
   npm test && node scripts/publish.mjs
   ```
   No hagas commit si falla cualquiera de las **24 pruebas** o si la generación de `dist/` arroja algún error.
4. **Push y Pull Request en GitHub:** sube la rama (`git push -u origin <rama>`) y abre un **Pull Request hacia `main`** en `nachomondragonara-beep/SecurLlave` para revisar el diff y la vista previa antes de fusionar.

---

## 3. Reglas Inquebrantables y Guardas Automáticas

1. **Cero cerrajería en la web pública:** SecurLlave es 100 % **Guarda Llaves Puro**. Ningún HTML en `dist/` ni `js/site.js` puede contener coincidencias con `/cerraj|apertura|bomb[ií]n|fresad|duplicad/i` (verificado en `test/alta-cerrajero.test.mjs`). `cerrajeros.html` y `alta-cerrajero.html` se excluyen de `dist/` y `sitemap.xml`, tienen `Disallow` en `robots.txt` y redirigen con `301` a `/` en `_redirects`.
2. **Privacidad Zero-Address:** jamás pidas calle, número de portal ni piso en ningún formulario, texto o flujo conversacional; solicita únicamente **barrio o código postal de Madrid** para concertar citas en un **Punto Neutral** público.
3. **Tokens dinámicos obligatorios:** en los HTML de la raíz nunca escribas tarifas ni el teléfono público como texto fijo; utiliza siempre `__P_*` y `__WA_*` para que `scripts/publish.mjs` los hornee en `dist/`.
4. **Cero frameworks ni fugas RGPD/AEPD:** HTML5 estático + `css/site.css` + JS vanilla sin bundlers de cliente. No añadas `<link>` directo a Google Fonts ni scripts de analítica/publicidad en `<head>`: `js/cookies.js` bloquea Google Fonts hasta aceptación explícita en `localStorage` (`securllave_cookie_consent`).
5. **Compatibilidad de `_redirects` con Cloudflare:** nunca añadas rewrites `200` ni códigos `301!` con exclamación (sintaxis exclusiva de Netlify). Workers Static Assets resuelve URLs limpias (`/terminos`, `/privacidad`, `/aviso-legal`, `/cookies`, `/gracias`) de forma nativa mediante `htmlHandling: "auto-trailing-slash"`.

---

## 4. Estructura del Repositorio

```text
├── AGENTS.md              # Este acuerdo operativo (flujo Git, guardas y arquitectura)
├── DESIGN.md              # Guía de diseño y conversión en 12 secciones (Clutter + Cuideo)
├── STATUS.md              # Resumen rápido del estado desplegado en producción
├── index.html             # Landing Guarda Llaves Puro (12 secciones, medios M-01..M-06 y formularios)
├── gracias.html           # Confirmación post-formulario (noindex)
├── aviso-legal.html       # LSSI-CE (Ignacio Mondragón Ara, NIF 51195804N, Madrid)
├── terminos.html          # Condiciones de custodia anual, Punto Neutral, PIN 2FA y desistimiento 14 días
├── privacidad.html        # RGPD/LOPDGDD 2.ª capa (Zero-Address, Cloudflare UE, Google Sheets, Meta)
├── cookies.html           # Política de cookies AEPD (localStorage + Google Fonts tras consentimiento)
├── favicon.ico            # Favicon multi-resolución en raíz (copiado a dist/)
├── site.webmanifest       # Manifiesto PWA en raíz (#FFFFFF / theme-color #0B2545, copiado a dist/)
├── _redirects             # Redirecciones 301 limpias de rutas retiradas (/cerrajeros*, /alta-cerrajero* -> /)
├── cloudflare.config.ts   # Configuración tipada del Worker securllave, Static Assets (dist/), D1 y R2 UE
├── migrations/
│   └── 0001_init.sql      # Esquema SQLite en Cloudflare D1 (form_submissions y whatsapp_sessions)
├── src/
│   └── worker.mjs         # Entrypoint del Worker (/api/forms, /api/whatsapp, /api/health, 301 www y ASSETS)
├── css/site.css           # Hoja de estilos única (paleta diurna Confianza Diurna + Rigor Técnico)
├── js/                    # site.js, cookies.js + autogenerados precios-public.js y whatsapp-number.js
├── lib/
│   ├── precios.mjs        # Planes (7 € / 23 € / A medida, envío 24,90 €), IVA 21 % y tokens __P_*
│   ├── forms/handler.mjs  # Recepción serverless POST /api/forms -> D1 UE + R2 UE + fallback Sheets
│   ├── storage/d1.mjs     # Adaptador Cloudflare D1 para formularios y sesiones WhatsApp
│   └── whatsapp/          # Asistente Cloud API: handler, flow, webhook, messages, phone y time (Europe/Madrid)
├── scripts/
│   ├── sync-whatsapp-number.mjs   # Sincroniza lib/{precios,whatsapp/phone}.mjs -> js/*
│   ├── publish.mjs                # Compila dist/, filtra páginas/carpetas retiradas y hornea __WA_* / __P_*
│   └── render-whatsapp-images.mjs # Rasteriza img/whatsapp/{puertas,cerraduras}.svg a .png
├── assets/
│   ├── brand/             # SVGs modo día/noche, favicons/PWA y og-image (hoja-de-muestra excluida de dist/)
│   └── media/             # Piezas reales M-01..M-06 en WebP+JPG (<180 KB) y vídeos MP4 faststart
├── test/                  # whatsapp.test.mjs, alta-cerrajero.test.mjs, cloudflare-worker.test.mjs y harness
└── docs/
    ├── marca.md           # Identidad visual, paleta diurna, logos, favicons y medios M-01..M-06
    ├── catalogo.md        # Catálogo de planes (7 €, 23 €, Empresa) y envío urgente (24,90 €)
    ├── DECISIONS.md       # Decisiones estratégicas y arquitectónicas (ADR-001 a ADR-006)
    ├── roadmap.md         # Estado actual y hoja de ruta por fases
    ├── MEDIA_BRIEF.md     # Especificación técnica y documental de M-01..M-06 (con MEDIA_CHECKLIST.csv)
    ├── WHATSAPP_SETUP.md  # Guía operativa de Meta WhatsApp Cloud API en Cloudflare
    └── ALTA_CERRAJERO.md  # Archivo histórico de la ruta retirada (/alta-cerrajero -> 301 /)
```

---

## 5. Arquitectura de Despliegue en Producción (Cloudflare UE)

SecurLlave se despliega **100 % en Cloudflare** (Netlify fue eliminado por completo del código y del DNS):

```text
GitHub (PR revisado -> main)
   │
   ▼  npm test && node scripts/publish.mjs (genera dist/ con tokens horneados)
Cloudflare Worker «securllave» (src/worker.mjs · cloudflare.config.ts · nodejs_compat)
   ├── Estáticos (ASSETS -> ./dist, htmlHandling: "auto-trailing-slash")
   │     └── /, /gracias, /aviso-legal, /terminos, /privacidad, /cookies, /favicon.ico, /site.webmanifest
   ├── POST /api/forms
   │     ├── Guarda envío en Cloudflare D1 UE (tabla form_submissions)
   │     ├── Guarda adjuntos opcionales en Cloudflare R2 UE (bucket securllave-uploads)
   │     └── Con JS: navegador envía en paralelo a Google Apps Script (tipo: "lead")
   │         Sin JS: el Worker reenvía a Google Sheets y responde 303 -> /gracias
   ├── GET & POST /api/whatsapp
   │     ├── Verifica token GET y firma HMAC-SHA256 POST de Meta Cloud API
   │     ├── Persiste sesiones con consistencia fuerte en Cloudflare D1 UE (whatsapp_sessions)
   │     └── Registra leads en Google Sheets y notifica a OPERATOR_WA_NUMBER (Graph API v22.0)
   └── GET /api/health
         └── 200 JSON { ok: true, service: "securllave", platform: "cloudflare-workers", hasDb, hasUploads }
```

### Recursos e identificadores en Cloudflare
- **Repositorio GitHub:** `nachomondragonara-beep/SecurLlave` (rama de producción: `main`).
- **CLI recomendada en terminal:** `cf` (lee `cloudflare.config.ts` directamente).
- **Cuenta Cloudflare:** `4b51fbf34591c714fa68c7ce62264a92`.
- **Zona DNS:** `securllave.com` (`5775415647757e7139b4dc72a93519c6`).
  - **Dominios del Worker (`securllave`):** `https://securllave.com` (canónico) y redirección `301` en el edge desde `https://www.securllave.com/*` → `https://securllave.com/*`.
  - **Correo electrónico:** registros `MX`, `SPF`, `DKIM` y `DMARC` de **ImprovMX** activos e intactos para `info@securllave.com`.
- **Base de datos Cloudflare D1 (`DB`):** `securllave-db` (`3cdb5282-74cc-40a7-bcd2-1b55a010ee36`, `jurisdiction: "eu"`), esquema en `migrations/0001_init.sql`.
- **Almacenamiento Cloudflare R2 (`UPLOADS`):** `securllave-uploads` (`jurisdiction: "eu"`).
- **Observabilidad:** Workers Logs e Invocation Traces habilitados al `100 %` (`headSamplingRate: 1`).
- **Secretos y variables del Worker** (*Workers & Pages → `securllave` → Settings → Variables and Secrets*):
  - Secretos Meta WhatsApp: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `OPERATOR_WA_NUMBER` (sin ellos `/api/whatsapp` devuelve `503 whatsapp_not_configured` de forma segura).
  - Variables opcionales: `WHATSAPP_PUBLIC_NUMBER`, `WHATSAPP_GRAPH_VERSION`, `APPS_SCRIPT_WEBHOOK`, `ENVIRONMENT` (`production`).

---

## 6. Comandos Locales de Trabajo

- `npm install` — Instala dependencias de desarrollo (`@resvg/resvg-js`).
- `npm test` — Sincroniza `js/whatsapp-number.js` y `js/precios-public.js` y ejecuta las **24 pruebas** (`whatsapp.test.mjs`, `alta-cerrajero.test.mjs`, `cloudflare-worker.test.mjs`).
- `npm run build` — Ejecuta `npm test && node scripts/publish.mjs` y deja `dist/` listo para desplegar.
- `npm run simulate` — Simula una conversación local del asistente de WhatsApp en consola.
- `npm run render:whatsapp` — Regenera `img/whatsapp/*.png` desde SVG.
