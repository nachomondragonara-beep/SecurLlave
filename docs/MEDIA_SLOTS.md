# Huecos de imagen y vídeo

La web se ve completa con ilustraciones en CSS y SVG. Cuando haya piezas generadas, se sueltan en `media/` con estos nombres. No hace falta tocar el HTML: `js/story.js` asigna `data-file` al vídeo y, si el archivo carga, sustituye a la ilustración.

| Archivo | Relación | Duración | Dónde se ve | Qué debe contar |
|---|---|---|---|---|
| `media/hero-loop.mp4` | 16:9 | 6–10 s, en bucle, sin audio | Hero de la portada | Una puerta de casa y el precio cerrado, sin texto incrustado |
| `media/hero-poster.webp` | 16:9 (1600×900) | fotograma | Póster del hero, antes de que arranque el vídeo | El mismo plano, quieto |
| `media/paso-cuenta.webp` | 9:16 | fotograma | Pantalla del móvil, paso 1 | Alguien escribe por WhatsApp desde el rellano |
| `media/paso-precio.webp` | 9:16 | fotograma | Paso 2 | El precio con IVA, antes de que salga nadie |
| `media/paso-camino.webp` | 9:16 | fotograma | Paso 3 | Estado «de camino» y una llegada de 30 a 50 min |
| `media/paso-apertura.webp` | 9:16 | fotograma | Paso 4 | Apertura sin romper, cerrajero identificado |
| `media/paso-pago.webp` | 9:16 | fotograma | Paso 5 | Un pago sin efectivo y la factura |
| `media/custodia-copia.webp` | 9:16 | fotograma | Custodia, paso 1 | La copia se hace delante del cliente |
| `media/custodia-precinto.webp` | 9:16 | fotograma | Custodia, paso 2 | Sobre precintado |
| `media/custodia-almacen.webp` | 9:16 | fotograma | Custodia, paso 3 | La copia guardada, sin dirección |
| `media/custodia-entrega.webp` | 9:16 | fotograma | Custodia, paso 4 | Entrega en un punto neutral, con PIN |
| `media/cerrajeros-loop.mp4` | 16:9 | 6–8 s, sin audio | Hero de cerrajeros | Un aviso por WhatsApp, con foto de la puerta |
| `media/cerrajeros-poster.webp` | 16:9 (1600×900) | fotograma | Póster de ese vídeo | El mismo plano, quieto |

Los fotogramas 9:16 van a 900×1600. Si un archivo no está, se sigue viendo el dibujo. No hace falta un GIF.