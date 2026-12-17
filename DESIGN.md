# DESIGN.md — Sistema de Diseño y Conversión de SecurLlave (Guarda Llaves Puro)

## 1. Dirección Creativa: Clutter + Cuideo
- **De Clutter (`clutter.com`):** Claridad visual inmediata para un servicio 100 % físico. Estructura limpia con mucho aire, explicación del proceso en 3 pasos muy visuales, comparativa directa frente a alternativas (cerrajero de 200 €, cerradura inteligente, esconder la llave) y fotografía/vídeo real del proceso físico.
- **De Cuideo (`cuideo.com`):** Estética luminosa, cálida y humana diseñada para servicios de máxima confianza personal. Transmite cercanía, verificación estricta y calma —nunca miedo ni estética oscura de ciencia ficción.
- **Regla visual estricta (Realismo documental):** Prohibidos los fondos negros futuristas, luces de neón o bancos de película. Toda fotografía y vídeo debe mostrar luz natural, personas reales en Madrid, entregas en cafeterías/puntos neutrales y el proceso físico real (sobre opaco con precinto `VOID`, firma cruzada del cliente y archivo en taller real).

## 2. Identidad de Negocio (Guarda Llaves Puro — Cero Cerrajería)
- **Qué somos:** Servicio de **custodia física segura de llaves en Madrid** con privacidad **Zero-Knowledge y Zero-Address**. El cliente entrega una copia que ya tiene; nosotros la recogemos en Punto Neutral y la custodiamos durante 12 meses. Cuando la necesita, se envía aparte por uso en Punto Neutral con PIN 2FA.
- **Prohibido mencionar en toda la web:** Cerrajeros, apertura de puertas, duplicado/copia de llaves, fresado digital, bombines o alta de cerrajeros.
- **Zona piloto:** Madrid Norte (Sanchinarro, Hortaleza, Las Tablas, Barrio del Pilar, Alcobendas, San Sebastián de los Reyes) y Madrid Capital.
- **Contacto:** `info@securllave.com` · Teléfono/WhatsApp: `__WA_*` (`747 01 09 21`).

## 3. Oferta y Planes (Fuente única en `lib/precios.mjs`)
1. **Plan Básico — `__P_PLAN_BASICO` (7 €/año):** Custodia segura de **1 llave** durante 12 meses + recogida inicial en Punto Neutral. Envío urgente aparte por uso.
2. **Plan Intermedio (Más popular) — `__P_PLAN_INTERMEDIO` (23 €/año):** Custodia segura de **2 a 5 llaves** (casa, pareja, familiares, trastero o segunda vivienda) + recogida inicial en Punto Neutral. Envío urgente aparte por uso.
3. **Plan Empresa — A medida (Contacto):** Para **aseguradoras de hogar, alquileres temporales/Airbnb, flotas de renting de coches y grandes tenedores**. Botón directo a formulario/WhatsApp comercial («Contactar para mejor precio»).

## 4. Sistema Visual y Tokens CSS (`css/site.css` — sin frameworks)
Definir exclusivamente en `:root` dentro de `css/site.css` con la paleta oficial **«Confianza Diurna + Rigor Técnico»** (80 % superficies luminosas / 20 % acentos; prohibido instalar Tailwind, Bootstrap o frameworks JS):

- **Superficies (80 % luminosidad tipo Cuideo/Clutter):**
  - `--bg-page: #FFFFFF` (Blanco Luminoso — fondo principal)
  - `--bg-soft: #F7F9FC` (Gris Hielo Suave — secciones alternas)
  - `--bg-warm: #F4F1EA` (Arena Cálida — bloques de confianza humana / seguridad)
  - `--bg-brand-dark: #020D24` (Azul Noche Logo — únicamente para footer y bloques de contraste)
- **Colores de marca y acción (20 % acentos):**
  - `--brand-primary: #0B2545` (Azul Marino Confianza — titulares y autoridad)
  - `--brand-accent: #0B74FF` (Azul Eléctrico Escudo — enlaces, focos e iconos)
  - `--brand-trust: #0F8B6D` (Verde Verificación — checks de seguridad, sellos Zero-Address y CTAs principales)
  - `--brand-trust-hover: #0B6E56`
- **Logotipo vectorial dual (`assets/brand/vectoriales-svg/`):**
  - Header claro (`#FFFFFF`): `/assets/brand/vectoriales-svg/logo-securllave-dia.svg` (`width="180" height="52"`).
  - Footer oscuro (`#020D24`): `/assets/brand/vectoriales-svg/logo-securllave-noche.svg` (`width="180" height="52"`).
- **Tipografía y texto:**
  - `--text-main: #102033` · `--text-muted: #52657A` · `--border-subtle: #E2E8F0`
  - Jerarquía oficial: `Plus Jakarta Sans` (`700`/`800` en titulares), `Inter` (`400`/`500` en cuerpo) y `JetBrains Mono` (`500` en códigos anónimos `1.4.8` y PIN 2FA `4829`), cargadas **únicamente tras consentimiento vía `js/cookies.js`**.
  - Fallback obligatorio inmediato (RGPD): `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (y `ui-monospace, SFMono-Regular, Menlo, monospace` para códigos).
- **Geometría y ritmo:**
  - Escala de espaciado múltiple de `8px` (`py-section: 80px` desktop / `56px` móvil).
  - Tarjetas limpias: `border-radius: 16px`, `1px solid var(--border-subtle)`, sombra suave `0 8px 24px rgba(11, 37, 69, 0.06)`.
  - Botones altos y cómodos en móvil (`min-height: 48px`, `border-radius: 12px`).

## 5. Arquitectura de Conversión de `index.html` (Orden Obligatorio)
1. **Header fijo limpio (blanco):** Logo SecurLlave + 4 enlaces (`Cómo funciona`, `Seguridad`, `Planes`, `Empresas`) + 1 botón CTA (`Guardar mi llave`). Sin enlaces a cerrajeros.
2. **Hero Split (2 columnas en desktop, apilado en móvil):**
   - Izquierda: Badge de zona (`Madrid Norte y Madrid Capital`), titular directo contra el dolor (*"No vuelvas a pagar 200 € por dejarte las llaves dentro"*), subtítulo claro (custodia desde 7 €/año, sin obras ni cerraduras inteligentes), 2 CTAs (`Ver planes desde 7 €` + `Hablar por WhatsApp`) y micro-sellos de confianza (`Sin dirección de tu casa`, `Sobre precintado y firmado por ti`, `Entrega en Punto Neutral con PIN`).
   - Derecha: Contenedor multimedia **foto/vídeo hero** (ratio 4:3 o 16:10, esquinas redondeadas, botón de reproducción o vídeo en bucle mudo con `poster` ligero) mostrando una escena cotidiana luminosa + tarjeta flotante discreta de proceso (`Código 1.4.8 · Precinto VOID intacto`).
3. **Franja de Tranquilidad / Comparativa rápida (estilo Clutter):** Contraste visual en 3 columnas: *Cerrajero urgente (150–200 €, espera nocturna, riesgo de taladro)* vs. *Cerradura inteligente (250–400 €, obras/permisos)* vs. *SecurLlave (desde 7 €/año, tu cerradura de siempre, entrega en Punto Neutral)*.
4. **Cómo funciona en 3 pasos visuales (foto/vídeo en cada paso):**
   - Paso 1: *Recogemos tu copia en un Punto Neutral* (cafetería o esquina de tu barrio, nunca en tu portal).
   - Paso 2: *La precintas y firmas tú mismo* (sobre opaco inviolable VOID con tu firma cruzada y código anónimo `X.X.X`).
   - Paso 3: *Te la entregamos cuando la necesites* (a ti o a quien autorices, en Punto Neutral y solo con PIN 2FA).
5. **Bloque «Seguridad en 5 Capas» (manejo de la objeción nº 1, estética Cuideo):**
   - Explicación clara, sin tecnicismos vacíos, de: (1) Zero-Address (nunca pedimos tu dirección), (2) Sobre opaco VOID + firma cruzada, (3) Archivo anónimo `X.X.X` aleatorio, (4) Bases de datos separadas, (5) Anti-suplantación con Palabra Clave + PIN 2FA.
   - Acompañado de espacio para **vídeo corto explicativo / demostración real del sobre VOID** (vertical u horizontal).
6. **Casos de uso reales (Particulares + Familias):** Olvido/pérdida de llaves + entregar acceso a familiares, limpieza o técnicos sin cruzar Madrid ni esconder llaves.
7. **Planes y Precios (3 tarjetas limpias):** Básico (1 llave · 7 €/año), Intermedio destacado (2–5 llaves · 23 €/año) y Empresa (Seguros, alquileres temporales, renting y grandes tenedores · Contacto). Nota transparente debajo explicando qué incluye la cuota anual (recogida + custodia 12 meses) y que el envío urgente se paga aparte solo cuando se usa.
8. **Bloque Empresas (B2B dedicado):** 4 tarjetas breves con dolor y beneficio para *Aseguradoras de hogar*, *Alquileres temporales / Airbnb*, *Renting y flotas de coches* y *Grandes tenedores / Fincas*, con CTA directo al formulario de contacto preseleccionando perfil Empresa.
9. **Acordeón de Objeciones (FAQ de alta conversión):** Respuestas honestas a las 6 dudas reales (*¿Sabéis dónde vivo?*, *¿Podéis hacer una copia de mi llave?*, *¿Qué pasa si me roban el móvil y las llaves a la vez?*, *¿Cuánto cuesta pedir mi llave cuando la necesito?*, *¿Qué tipos de llaves aceptáis?*, *¿Cómo cancelo o recupero mi llave?*).
10. **Sección Sobre Nosotros (confianza humana tipo Cuideo):** Historia cercana de Nacho Mondragón en Madrid Norte + fotos reales.
11. **Formulario único de Solicitud / Contacto (`custodia` y `contacto`):**
    - **REGLA ZERO-ADDRESS:** Prohibido pedir calle, portal o piso. Solo: Nombre, Email, Teléfono, Barrio/CP de Madrid, Plan de interés (`Básico 1 llave - 7€`, `Intermedio 2-5 llaves - 23€`, `Empresa - A medida`) y mensaje opcional.
12. **Footer sobrio:** Logo, email `info@securllave.com`, WhatsApp, enlaces legales (`aviso-legal`, `privacidad`, `cookies`, `terminos`) y copyright.

## 6. Reglas Técnicas Innegociables (Compatibilidad con `AGENTS.md`)
1. **Cero frameworks ni bundlers de cliente:** Solo HTML5, `css/site.css` y JS vanilla.
2. **Tokens dinámicos obligatorios:** Usar `__P_*` (desde `lib/precios.mjs`) y `__WA_*` (desde `lib/whatsapp/phone.mjs`). Nunca editar a mano `js/precios-public.js` ni `js/whatsapp-number.js`.
3. **RGPD intacto:** Respetar `js/cookies.js` (no añadir `<link>` directo a Google Fonts ni trackers en `<head>`).
4. **Formularios y webhooks intactos:** Mantener `data-cf-form="true"`, `bot-field`, y el doble envío a Google Apps Script + Cloudflare (`/api/forms` → D1) en `js/site.js` sin romper el contrato JSON (`tipo: "lead"`).
5. **Páginas obsoletas de cerrajeros:** Retirar todos los enlaces públicos a `cerrajeros.html` y `alta-cerrajero.html` de la web y del `sitemap.xml`, manteniendo `npm test && node scripts/publish.mjs` 100 % en verde.
6. **Multimedia preparada para activos reales:** Dejar contenedores `<picture>` / `<video>` semánticos y responsivos con `assets/media/` y un bloque de placeholders elegantes con comentarios `<!-- MEDIA: ... -->` indicando medidas exactas y escena para sustituir por las fotos y vídeos reales sin tocar el layout.