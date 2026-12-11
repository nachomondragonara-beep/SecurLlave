# SecurLlave

Web estática de SecurLlave (securllave.com, securllave.es, securllave.app). Netlify publica la raíz del repositorio, sin paso de build.

- `index.html` — cerrajero de confianza con precio cerrado y custodia de copia de llave
- `cerrajeros.html` — alta para cerrajeros de la red
- `aviso-legal.html`, `terminos.html`, `privacidad.html` y `cookies.html` — textos legales (diciembre 2026), con extremos por confirmar para el abogado
- `js/cookies.js` — aviso de cookies; las tipografías de Google no se piden hasta que se aceptan
- Formularios Netlify: `contacto`, `custodia` y `cerrajero`
- Cada envío también se manda al webhook de Google Apps Script ya existente (`tipo: lead`)
- WhatsApp: cada botón abre un chat con saludo y origen. El número público está en `lib/whatsapp/phone.mjs` (o en `WHATSAPP_PUBLIC_NUMBER` al publicar). El asistente es la función `/api/whatsapp`. Cómo encenderlo está en `docs/WHATSAPP_SETUP.md`
