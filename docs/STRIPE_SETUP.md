# Configuración de Stripe en Cloudflare Workers

## Secretos (nunca en Git)
- `STRIPE_SECRET_KEY`: clave secreta de Stripe (`sk_test_...` o `sk_live_...`).
- `STRIPE_WEBHOOK_SECRET`: firma del endpoint `POST /api/stripe/webhook` (`whsec_...`).

## Variables (`vars` en `wrangler.jsonc` o entorno)
- `STRIPE_PRICE_BASICO`: Price ID anual del Plan Básico (7 €/año, IVA 21 % incluido).
- `STRIPE_PRICE_INTERMEDIO`: Price ID anual del Plan Intermedio (23 €/año, IVA 21 % incluido).
- `STRIPE_PORTAL_RETURN_URL`: `https://securllave.com/`

## Reglas operativas
- Zero-Address: no solicitar ni almacenar direcciones postales de viviendas en D1 ni en Stripe.
- Plan Empresa: presupuesto a medida por contacto/WhatsApp (`+34 747 01 09 21`).
- Envío urgente de llaves (24,90 €): cobro puntual posterior, no incluido en el alta.
