# Hoja de Ruta (Roadmap) · SecurLlave

## Estado Actual (14 de diciembre de 2026)
- Landing migrada a **Guarda Llaves Puro** (planes 7 €, 23 € y Empresa) y estética diurna Clutter + Cuideo.
- CRM operativo conectado mediante webhook de Google Apps Script a Google Sheets (`Leads_Contacto`).
- En curso: salida definitiva de Netlify hacia **Cloudflare Workers**, consolidación de `docs/` e integración de activos de marca y medios.

## Fase 1 · Hasta el 31 de diciembre de 2026 (Ejecución con Antigravity en rama + PR)
1. **Infraestructura Cloudflare Workers:** Desacoplar código residual de Netlify (`netlify.toml`, atributos `data-netlify`, funciones Netlify), validar build `npm test && node scripts/publish.mjs` -> `dist/` y activar vistas previas automáticas por PR en Cloudflare Workers.
2. **Consolidación documental:** Mantener `AGENTS.md` + `docs/{marca,catalogo,DECISIONS,roadmap}.md` como única fuente de verdad técnica y eliminar archivos duplicados en raíz (`DESIGN.md`, `MEDIA_BRIEF.md`, `STATUS.md`).
3. **Cierre multimedia:** Publicar los 2 vídeos optimizados (`M-01` y `M-05`) junto con las 6 fotografías documentales en `assets/media/`.
4. **Backlog para Jules (sin etiqueta `"jules"` hasta el 1 de enero):** Preparar issues en GitHub para migración del bot de WhatsApp (`/api/whatsapp`) a Cloudflare Workers Functions + KV y automatización de cobros con Stripe Payment Links.

## Fase 2 · Desde el 1 de enero de 2027 (Ejecución autónoma con Jules)
1. Etiquetar con `"jules"` las issues priorizadas cada lunes tras revisión de métricas con Grok Bot.
2. Revisar cada PR de Jules en la vista previa de Cloudflare Workers y fusionar por lotes los viernes.