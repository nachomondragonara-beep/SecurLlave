# Estado Actual y Hoja de Ruta (Roadmap) — SecurLlave

Seguimiento vivo del estado en producción de **SecurLlave** (`securllave.com`) y planificación priorizada de próximos hitos técnicos y comerciales en Madrid.

---

## 1. Fotografía del Estado Actual (14 de diciembre de 2026)

| Área | Estado | Detalle verificado |
|---|---|---|
| **Modelo comercial web** | En producción | 100 % **Guarda Llaves Puro**: Plan Básico (`7 €/año`), Plan Intermedio (`23 €/año`), Plan Empresa (`A medida`) y envío urgente (`24,90 €/uso`, IVA 21 % inc.) |
| **Abandono de cerrajería** | Completado | 0 menciones públicas en `dist/` y `js/site.js` (protegido por tests); `/cerrajeros` y `/alta-cerrajero` excluidas de `dist/` y `sitemap.xml`, bloqueadas en `robots.txt` y redirigidas `301` a `/` |
| **Identidad visual y PWA** | En producción | Paleta diurna «Confianza Diurna + Rigor Técnico» (`css/site.css`), logos vectoriales día/noche (`assets/brand/`), `/favicon.ico`, `/site.webmanifest` (`#0B2545`) y `og-image-securllave.png` (`1200×630`) |
| **Multimedia documental** | En producción | Piezas reales `M-01` a `M-06` en `assets/media/` (`WebP` + `JPG` `< 180 KB` y 2 vídeos `MP4` `faststart`) integradas en `index.html` sin placeholders |
| **Infraestructura cloud** | En producción | Migración completa de Netlify a **Cloudflare Workers + Static Assets** (`securllave`), **D1 UE** (`securllave-db`) y **R2 UE** (`securllave-uploads`) con Logs y Traces al `100 %` |
| **Captación y formularios** | Operativos | Formularios Zero-Address `custodia` y `contacto` con doble envío (`/api/forms` → D1 UE + webhook Google Sheets `tipo: "lead"`) y fallback `303` a `/gracias` sin JS |
| **Calidad y tests** | `24 / 24` en verde | `npm test && node scripts/publish.mjs` valida bot WhatsApp, validadores, exclusión de cerrajería, enlaces/anclas en `dist/` y Worker D1/R2 |
| **Gobernanza Git y docs** | Activa | Estructura `docs/` consolidada (`marca.md`, `catalogo.md`, `DECISIONS.md`, `roadmap.md`) y flujo obligatorio por ramas + Pull Request sin push directo a `main` |

---

## 2. Fases de la Hoja de Ruta

### Fase 1 — Pivote Guarda Llaves Puro, Marca Diurna y Cloudflare UE *(Completada · Diciembre 2026)*
- [x] Rediseño integral de `index.html` (12 secciones de conversión Clutter + Cuideo) y `css/site.css` con paleta diurna.
- [x] Integración de `assets/brand/`, `favicon.ico`, `site.webmanifest` y las 6 piezas reales `M-01`..`M-06` en `assets/media/`.
- [x] Actualización de textos legales (`aviso-legal.html`, `terminos.html`, `privacidad.html`, `cookies.html`) al modelo Zero-Address y encargados en la UE (Cloudflare).
- [x] Migración de alojamiento, formularios y sesiones de Netlify a Cloudflare Workers + D1 (`eu`) + R2 (`eu`), manteniendo correo `info@securllave.com` (ImprovMX) y webhook de Google Sheets.
- [x] Consolidación documental en `docs/` y `AGENTS.md`.

### Fase 2 — WhatsApp Cloud API 100 % Custodia y Previews CI/CD *(Corto plazo · Próximo hito)*
- [ ] **Activación del número SIM en Meta WhatsApp Cloud API:** configurar secretos de producción en el Worker `securllave` (`WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `OPERATOR_WA_NUMBER`) según `docs/WHATSAPP_SETUP.md`.
- [ ] **Alineación conversacional del asistente `/api/whatsapp` a Guarda Llaves Puro:** sustituir el flujo heredado de triaje de incidencias de puerta por flujos guiados de (a) *Alta / cita en Punto Neutral*, (b) *Solicitud urgente de entrega de sobre con Palabra Clave + PIN 2FA* y (c) *Consulta Empresa B2B*, retirando entonces los tokens heredados `TARIFF` de `lib/precios.mjs`.
- [ ] **CI/CD con vistas previas por Pull Request:** workflow de GitHub Actions que ejecute `npm test && node scripts/publish.mjs` y publique Preview URLs de Cloudflare Workers en cada PR antes de fusionar a `main`.

### Fase 3 — Tracción Piloto en Madrid Norte y Madrid Capital *(Medio plazo)*
- [ ] **Primeros 100 clientes particulares en custodia activa** (Sanchinarro, Hortaleza, Las Tablas, Barrio del Pilar, Alcobendas, San Sebastián de los Reyes y Madrid Capital), midiendo conversión entre Plan Básico (`7 €`) y Plan Intermedio (`23 €`).
- [ ] **Acuerdos piloto B2B** en los 4 verticales prioritarios (administración de fincas/grandes tenedores, gestores de alquiler temporal, flotas de renting y corredurías/aseguradoras).
- [ ] **Flujo de confirmación y recordatorio de renovación anual (12 meses)** sin almacenar nunca direcciones postales.

### Fase 4 — Operativa Escalada en Comunidad de Madrid *(Largo plazo)*
- [ ] **Panel operativo interno autenticado (Cloudflare Access + D1 UE):** gestión disociada de citas en Puntos Neutrales, generación auditable de códigos PIN 2FA efímeros y registro de actas de entrega/reprecintado `VOID`.
- [ ] **Ampliación progresiva de cobertura geográfica** a nuevos distritos y municipios metropolitanos manteniendo el compromiso orientativo de entrega urgente `~45 min` (`24,90 €/uso`).
