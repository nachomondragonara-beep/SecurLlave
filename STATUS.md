# Estado en producción — SecurLlave (securllave.com)
- **Última fecha**: Actualizado el **2026-12-14** (último cambio funcional en `main`: **2026-12-11**, commit `f12bc60` — *Alta de cerrajero por pasos #6*).
- **Dominios y despliegue**: `securllave.com` (`.es`, `.app`) en Netlify, compilado con `npm test && node scripts/publish.mjs` sobre `dist/`.
- **Páginas principales desplegadas (4)**: `/` (`index.html`), `/cerrajeros`, `/alta-cerrajero` (`noindex`, enlace directo) y `/gracias`.
- **Páginas legales desplegadas (4)**: `/aviso-legal`, `/terminos`, `/privacidad` y `/cookies` (URLs limpias `200` vía `_redirects` y control RGPD de Google Fonts).
- **Formularios activos (3)**: `contacto` y `custodia` (`index.html`), y el wizard de 7 pasos `alta-cerrajero` (`alta-cerrajero.html`; reemplaza al antiguo `cerrajero`).
- **Integración de formularios**: Envío dual a **Netlify Forms** (adjuntos opcionales hasta 6 MB) y webhook **Google Apps Script → Google Sheets** (`tipo: "lead"` / `pestana: "Cerrajeros"`).
- **WhatsApp directo**: Botones `wa.me` operativos hacia `+34 633 654 734` con mensaje predefinido y etiqueta `(origen: ...)`.
- **Asistente `/api/whatsapp`**: Netlify Function desplegada con triaje, sesiones en Netlify Blobs (`eu-central-1`) y aviso a Sheets (operativa al configurar variables de Meta).
- **Tarifas en producción**: Precios cerrados con IVA 21 % incluido desde `lib/precios.mjs` (105 €–325 € según puerta/horario; salida fallida 45 €).
