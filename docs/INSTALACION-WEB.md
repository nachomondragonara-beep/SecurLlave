# Guía de Instalación de Logotipos y Favicons en `securllave.com`

## 1. Estructura recomendada en tu repositorio (`assets/brand/`)
Copia los archivos de este paquete dentro de tu proyecto web siguiendo esta ruta:

```text
tu-proyecto/
├── favicon.ico                         <-- Copiar desde favicons-y-pwa/favicon.ico (en la raíz)
├── site.webmanifest                    <-- Copiar desde favicons-y-pwa/site.webmanifest (en la raíz)
└── assets/
    └── brand/
        ├── logo-securllave-dia.svg             (Header principal sobre fondo blanco)
        ├── logo-securllave-noche.svg           (Footer oscuro y bloques #020D24 / #0B2545)
        ├── logo-securllave-mono-marino.svg     (Documentos, impresión a 1 tinta)
        ├── logo-securllave-mono-blanco.svg     (Sellos sobre fondo oscuro)
        ├── logo-securllave-mono-negro.svg      (Grabado / facturas)
        ├── isotipo-securllave-dia.svg          (Menú móvil compacto)
        ├── isotipo-securllave-noche.svg        (Avatares / badges oscuros)
        ├── logo-securllave-dia.png             (Fallback PNG 660x190)
        ├── logo-securllave-dia@2x.png          (Fallback PNG Retina 1320x380)
        ├── logo-securllave-noche.png           (Fallback PNG oscuro 660x190)
        ├── favicon.svg                         (Favicon vectorial moderno)
        ├── safari-pinned-tab.svg               (Icono monocromo Safari)
        ├── favicon-16x16.png
        ├── favicon-32x32.png
        ├── apple-touch-icon.png                (180x180 para iPhone / iPad)
        ├── android-chrome-192x192.png
        ├── android-chrome-512x512.png
        └── og-image-securllave.png             (1200x630 para WhatsApp, LinkedIn y X)
```

---

## 2. Etiquetas `<head>` listas para pegar en `index.html`, `gracias.html` y legales

```html
<!-- Favicons y App Icons SecurLlave -->
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/assets/brand/favicon.svg" type="image/svg+xml">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/brand/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="/assets/brand/favicon-16x16.png">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/brand/apple-touch-icon.png">
<link rel="mask-icon" href="/assets/brand/safari-pinned-tab.svg" color="#0B74FF">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#0B2545">

<!-- Open Graph / WhatsApp / LinkedIn -->
<meta property="og:title" content="SecurLlave — Custodia Segura de Llaves Zero-Knowledge en Madrid">
<meta property="og:description" content="Quedarte fuera de casa ya no cuesta 200 €. Custodia anónima desde 7 €/año y entrega en Punto Neutral con PIN 2FA.">
<meta property="og:image" content="https://securllave.com/assets/brand/og-image-securllave.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
```

---

## 3. Código HTML para Header (Modo Día) y Footer (Modo Noche)

### En el `<header>` (sobre fondo claro `#FFFFFF`):
```html
<a href="/" class="brand-logo" aria-label="SecurLlave Inicio">
  <img
    src="/assets/brand/logo-securllave-dia.svg"
    alt="SecurLlave — Custodia Segura de Llaves"
    width="180"
    height="52"
    decoding="async"
  />
</a>
```

### En el `<footer>` (sobre fondo oscuro `#020D24` o `#0B2545`):
```html
<a href="/" class="brand-logo-footer" aria-label="SecurLlave Inicio">
  <img
    src="/assets/brand/logo-securllave-noche.svg"
    alt="SecurLlave — Custodia Segura de Llaves"
    width="180"
    height="52"
    loading="lazy"
    decoding="async"
  />
</a>
```
