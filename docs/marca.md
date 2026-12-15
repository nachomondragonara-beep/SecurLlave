# Sistema de Marca, Diseño y Medios · SecurLlave

## 1. Dirección Creativa («Confianza Diurna + Rigor Técnico»)
- **Inspiración:** Claridad de proceso físico tipo **Clutter** + calidez humana y confianza personal tipo **Cuideo**.
- **Proporción cromática:** **80 % superficies claras y luminosas** y **20 % acentos institucionales y de verificación**.
- **Realismo documental:** Luz natural diurna en Madrid, escenas cotidianas en cafeterías o plazas de barrio sin portales ni números de calle, especialistas con polo azul marino `#0B2545` y logotipo oficial bordado, llaves de seguridad de puntos y sobres opacos compactos (`8 × 12 cm`) con precinto rojo `VOID`, firma manuscrita cruzada y código anónimo `X.X.X` (ej. `1.4.8`).
- **Prohibido:** Fondos negros futuristas de ciencia ficción, neones, tonos morados ajenos a la paleta o estética de cerrajería tradicional.

## 2. Paleta Oficial (`:root` en `css/site.css`)
- `--bg-page: #FFFFFF` — Blanco Luminoso (fondo principal)
- `--bg-soft: #F7F9FC` — Gris Hielo Suave (secciones alternas y tablas)
- `--bg-warm: #F4F1EA` — Arena Cálida (bloques humanos y testimonios)
- `--brand-primary: #0B2545` — Azul Marino Confianza (titulares, autoridad y polo uniforme)
- `--brand-accent: #0B74FF` — Azul Eléctrico Escudo (enlaces, iconos y escudo del logo)
- `--brand-trust: #0F8B6D` — Verde Verificación (checks Zero-Address, PIN 2FA y CTA principal)
- `--bg-brand-dark: #020D24` — Azul Noche Logo (footer y franja de contraste)

## 3. Tipografía (con bloqueo RGPD vía `js/cookies.js`)
- **Titulares:** `Plus Jakarta Sans` (`700` / `800`)
- **Cuerpo:** `Inter` (`400` / `500`)
- **Códigos `X.X.X` y PIN 2FA:** `JetBrains Mono` (`500`)
- **Fallback obligatorio (antes de consentimiento):** `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (nunca añadir `<link>` directo a Google Fonts en `<head>`).

## 4. Sistema de Logotipo Dual y Favicons (`assets/brand/`)
- **Header claro (`#FFFFFF`):** `/assets/brand/vectoriales-svg/logo-securllave-dia.svg` (`width="180" height="52"`).
- **Footer oscuro (`#020D24`):** `/assets/brand/vectoriales-svg/logo-securllave-noche.svg` (`width="180" height="52"`).
- **Raíz y PWA:** `favicon.ico` y `site.webmanifest` en raíz (`./`), acompañados de `/assets/brand/vectoriales-svg/favicon.svg`, `safari-pinned-tab.svg`, `/assets/brand/favicons-y-pwa/` (`16x16`, `32x32`, `apple-touch-icon.png`, `android-chrome-192x192.png`, `android-chrome-512x512.png`) y `/assets/brand/redes-y-opengraph/og-image-securllave.png` (`1200×630`).

## 5. Inventario Multimedia (`assets/media/`)
| ID | Sección `index.html` | Archivo WebP / MP4 | Fallback / Poster | Proporción | Peso máx. |
| :--- | :--- | :--- | :--- | :---: | :---: |
| `M-01` | Hero Split | **Animación SVG inline** (`#securllave-hero-flow` en `.sl-hero-visual`, controlada por `js/hero-animation.js`; fondo transparente, sin marco ni texto, 4 fases de 3,5 s en bucle) | Sin póster: respeta `prefers-reduced-motion` mostrando la fase 1 estática | `4:3` (`viewBox 800×600`) | Vectorial inline (sin archivo externo) |
| `M-02` | Paso 1 · Punto Neutral | `paso-1-punto-neutral.webp` | `paso-1-punto-neutral.jpg` | `4:3` (`1200×900`) | `< 150 KB` |
| `M-03` | Paso 2 · Sobre VOID y Firma | `paso-2-sobre-void-firma.webp` | `paso-2-sobre-void-firma.jpg` | `4:3` (`1200×900`) | `< 150 KB` |
| `M-04` | Paso 3 · Entrega PIN 2FA | `paso-3-entrega-pin-2fa.webp` | `paso-3-entrega-pin-2fa.jpg` | `4:3` (`1200×900`) | `< 150 KB` |
| `M-05` | Seguridad en 5 Capas | `demo-sobre-void-real.webp` (o `.mp4`) | `demo-sobre-void-real.jpg` | `4:5` (`1080×1350`) | `< 180 KB` / `< 4 MB` |
| `M-06` | Sobre Nosotros | `sobre-nosotros-nacho-mondragon.webp` | `sobre-nosotros-nacho-mondragon.jpg` | `4:3` (`1200×900`) | `< 160 KB` |