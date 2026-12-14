# Guía de Producción Multimedia — SecurLlave (Guarda Llaves Puro)

Documento de rodaje, exportación e integración para sustituir los 6 placeholders visuales (`<!-- MEDIA: ... -->`) de `index.html` por fotografías y vídeos reales siguiendo la dirección creativa **Clutter + Cuideo** (`DESIGN.md`).

---

## 1. Reglas Visuales de Rodaje (Realismo Documental)
- **Luz y atmósfera:** Siempre **luz natural diurna**, tonos cálidos y cotidianos en Madrid. Prohibidos los fondos oscuros, luces de neón, cámaras acorazadas de película o estética fría de ciencia ficción.
- **Privacidad real en plano (Zero-Address):** Ninguna foto ni vídeo debe mostrar portales residenciales identificables, placas de calle con número exacto, datos personales reales en etiquetas ni el dentado en alta resolución de una llave real de cliente (usar una llave de atrezo o cubrir la punta dentro del sobre).
- **Protagonistas físicos obligatorios:**
  1. **Sobre opaco blanco/kraft de seguridad** con banda adhesiva térmica **`VOID`**.
  2. **Rotulador permanente oscuro** haciendo una **firma cruzada** que atraviese el precinto y el sobre.
  3. **Etiqueta limpia con código anónimo `X.X.X`** (ej. `1.4.8` o `4.2.9`), sin nombres ni direcciones.
  4. **Entorno de Punto Neutral:** mesa luminosa de cafetería, terraza tranquila o plaza reconocible de barrio en Madrid Norte / Madrid Capital.

---

## 2. Inventario de Piezas (`assets/media/`)

| ID | Sección (`index.html`) | Nombre de archivo en `assets/media/` | Tipo | Proporción y resolución | Peso máximo | Estado |
|---|---|---|---|---|---|---|
| **M-01** | Hero Split (`#contenido`) | `hero-entrega-punto-neutral.mp4`<br>`hero-entrega-punto-neutral.webp` (poster) | Vídeo loop mudo (15–25 s) + Poster | **16:10** · `1600 × 1000 px` | `< 3 MB` (MP4)<br>`< 180 KB` (WebP) | [x] Integrado |
| **M-02** | Cómo funciona · Paso 1 (`#como-funciona`) | `paso-1-punto-neutral.webp`<br>`paso-1-punto-neutral.jpg` (fallback) | Fotografía | **4:3** · `1200 × 900 px` | `< 150 KB` | [x] Integrado |
| **M-03** | Cómo funciona · Paso 2 (`#como-funciona`) | `paso-2-sobre-void-firma.webp`<br>`paso-2-sobre-void-firma.jpg` (fallback) | Fotografía | **4:3** · `1200 × 900 px` | `< 150 KB` | [x] Integrado |
| **M-04** | Cómo funciona · Paso 3 (`#como-funciona`) | `paso-3-entrega-pin-2fa.webp`<br>`paso-3-entrega-pin-2fa.jpg` (fallback) | Fotografía | **4:3** · `1200 × 900 px` | `< 150 KB` | [x] Integrado |
| **M-05** | Seguridad en 5 Capas (`#seguridad`) | `demo-sobre-void-real.mp4`<br>`demo-sobre-void-real.webp` (poster) | Vídeo demostrativo (30–45 s) + Poster | **4:5** vertical · `1080 × 1350 px` | `< 4 MB` (MP4)<br>`< 180 KB` (WebP) | [x] Integrado |
| **M-06** | Sobre Nosotros (`#nosotros`) | `sobre-nosotros-nacho-mondragon.webp`<br>`sobre-nosotros-nacho-mondragon.jpg` (fallback) | Fotografía | **4:3** · `1200 × 900 px` | `< 160 KB` | [x] Integrado |

---

## 3. Detalle Escena por Escena y Marcas Literales `<!-- MEDIA: ... -->`

### M-01 · Hero Split (Vídeo + Poster)
- **Marca en `index.html` (línea 168):**
  ```html
  <!-- MEDIA: assets/media/hero-entrega-punto-neutral.mp4 (poster: assets/media/hero-entrega-punto-neutral.webp) | 16:10 (1600x1000 px) | Escena cotidiana con luz natural de mañana en terraza de cafetería de Madrid Norte: cliente firmando y entregando su sobre opaco blanco con precinto VOID -->
  ```
- **Guion visual (15–25 s en bucle sin audio):**
  1. *(0–6 s)* Plano medio-corto luminoso en mesa de cafetería (taza de café al lado). El cliente introduce su llave en el sobre opaco.
  2. *(6–13 s)* Retira la tira protectora del adhesivo de seguridad `VOID`, presiona la solapa y estampa su firma cruzada con rotulador permanente.
  3. *(13–20 s)* Entrega el sobre cerrado con etiqueta `Código 1.4.8` en mano con gesto tranquilo y cercano.

### M-02 · Paso 1: Recogida en Punto Neutral (Foto)
- **Marca en `index.html` (línea 298):**
  ```html
  <!-- MEDIA: assets/media/paso-1-punto-neutral.webp | 4:3 (1200x900 px) | Encuentro diurno en cafetería o plaza de barrio en Madrid: recogida en mano lejos del portal del cliente -->
  ```
- **Encuadre:** Plano medio con profundidad de campo suave en terraza o entrada luminosa de cafetería de barrio en Madrid, saludándose con el sobre de bienvenida encima de la mesa.

### M-03 · Paso 2: Precintado y Firma Cruzada (Foto)
- **Marca en `index.html` (línea 324):**
  ```html
  <!-- MEDIA: assets/media/paso-2-sobre-void-firma.webp | 4:3 (1200x900 px) | Primer plano con luz natural de las manos del cliente cerrando el precinto VOID y firmando encima con rotulador permanente -->
  ```
- **Encuadre:** Plano cenital o 45° muy nítido de las manos del cliente terminando de firmar sobre la banda `VOID` del sobre, donde se lee claramente la etiqueta `CÓDIGO X.X.X` y ningún dato personal.

### M-04 · Paso 3: Entrega con PIN 2FA (Foto)
- **Marca en `index.html` (línea 349):**
  ```html
  <!-- MEDIA: assets/media/paso-3-entrega-pin-2fa.webp | 4:3 (1200x900 px) | Entrega del sobre precintado intacto a la clienta o familiar autorizado en Punto Neutral tras comprobar PIN de 4 dígitos -->
  ```
- **Encuadre:** Plano medio-corto mostrando a la clienta (o familiar autorizado) con su móvil mostrando un código PIN de 4 dígitos mientras recibe en mano su sobre `VOID` intacto en un Punto Neutral.

### M-05 · Seguridad en 5 Capas: Demostración Real del Sobre VOID (Vídeo + Poster)
- **Marca en `index.html` (línea 435):**
  ```html
  <!-- MEDIA: assets/media/demo-sobre-void-real.mp4 (poster: assets/media/demo-sobre-void-real.webp) | 4:5 (1080x1350 px) | Vídeo corto demostrativo en primer plano con luz natural enseñando cómo reacciona el precinto VOID al despegarse y cómo se verifica la firma cruzada del cliente -->
  ```
- **Guion visual (30–45 s, formato vertical `4:5` compatible también con Reels/WhatsApp):**
  1. *(0–10 s)* Mostrar el sobre opaco contra una fuente de luz para demostrar que no se transparenta la silueta ni el dentado de la llave.
  2. *(10–22 s)* Cerrar el precinto térmico y hacer una firma cruzada real sobre la unión.
  3. *(22–38 s)* Intentar despegar una esquina del precinto ante cámara: enseñar en primer plano cómo aparece inmediatamente la leyenda indeleble `VOID / OPEN` y cómo es imposible volver a cuadrar el trazo de la firma.

### M-06 · Sobre Nosotros: Nacho Mondragón en Madrid Norte (Foto)
- **Marca en `index.html` (línea 727):**
  ```html
  <!-- MEDIA: assets/media/sobre-nosotros-nacho-mondragon.webp | 4:3 (1200x900 px) | Fotografía real y cercana con luz natural de Nacho Mondragón en Madrid Norte mostrando un sobre precintado VOID y el archivo físico ordenado por códigos X.X.X -->
  ```
- **Encuadre:** Retrato editorial cercano con luz natural lateral de Nacho Mondragón mirando a cámara con expresión cálida y profesional, sosteniendo un sobre precintado y con archivadores numerados por rangos `X.X.X` ligeramente desenfocados al fondo.

---

## 4. Código HTML Listo para Sustituir cada Placeholder

`css/site.css` ya incluye todas las reglas para `.media-frame picture`, `.media-frame img` y `.media-frame video` (`width: 100%; height: 100%; object-fit: cover;`). Cuando guardes los archivos en `assets/media/`, solo tienes que cambiar el `<div class="media-placeholder">...</div>` correspondiente en `index.html` por el bloque de abajo y ejecutar `npm test && node scripts/publish.mjs`.

### A. Reemplazo M-01 (Hero Split · Vídeo en bucle mudo)
```html
<video
  src="assets/media/hero-entrega-punto-neutral.mp4"
  poster="assets/media/hero-entrega-punto-neutral.webp"
  autoplay
  muted
  loop
  playsinline
  preload="metadata"
  width="1600"
  height="1000"
  aria-label="Cliente precintando y firmando su sobre VOID en un Punto Neutral de Madrid">
</video>
```

### B. Reemplazo M-02 (Paso 1 · Foto)
```html
<picture>
  <source srcset="assets/media/paso-1-punto-neutral.webp" type="image/webp">
  <img
    src="assets/media/paso-1-punto-neutral.jpg"
    width="1200"
    height="900"
    loading="lazy"
    decoding="async"
    alt="Encuentro en cafetería como Punto Neutral en Madrid para recoger la llave sin ir al portal">
</picture>
```

### C. Reemplazo M-03 (Paso 2 · Foto)
```html
<picture>
  <source srcset="assets/media/paso-2-sobre-void-firma.webp" type="image/webp">
  <img
    src="assets/media/paso-2-sobre-void-firma.jpg"
    width="1200"
    height="900"
    loading="lazy"
    decoding="async"
    alt="Manos del cliente cerrando el sobre opaco VOID y haciendo su firma cruzada con código X.X.X">
</picture>
```

### D. Reemplazo M-04 (Paso 3 · Foto)
```html
<picture>
  <source srcset="assets/media/paso-3-entrega-pin-2fa.webp" type="image/webp">
  <img
    src="assets/media/paso-3-entrega-pin-2fa.jpg"
    width="1200"
    height="900"
    loading="lazy"
    decoding="async"
    alt="Entrega en mano del sobre VOID intacto tras validar el PIN 2FA en un Punto Neutral">
</picture>
```

### E. Reemplazo M-05 (Seguridad 5 Capas · Vídeo demostración sobre VOID)
```html
<video
  src="assets/media/demo-sobre-void-real.mp4"
  poster="assets/media/demo-sobre-void-real.webp"
  controls
  playsinline
  preload="none"
  width="1080"
  height="1350"
  aria-label="Demostración real del precinto térmico VOID y verificación de firma cruzada">
</video>
```

### F. Reemplazo M-06 (Sobre Nosotros · Foto Nacho Mondragón)
```html
<picture>
  <source srcset="assets/media/sobre-nosotros-nacho-mondragon.webp" type="image/webp">
  <img
    src="assets/media/sobre-nosotros-nacho-mondragon.jpg"
    width="1200"
    height="900"
    loading="lazy"
    decoding="async"
    alt="Nacho Mondragón, fundador de SecurLlave en Madrid Norte, junto al archivo anónimo de sobres VOID">
</picture>
```
