# SEO y palabras clave — SecurLlave (Guarda Llaves)

Fecha: 2026-12-16 · Rama: `seo/keywords-guarda-llaves`
Negocio: **solo guarda de llaves** (custodia física de llaves de repuesto en Madrid). Planes: Básico 7 €/año, Intermedio 23 €/año, Empresa a medida, envío urgente 24,90 € (IVA incluido). No hay servicio de cerrajería.

## 1. Qué se ha investigado y con qué datos
- Resultados de búsqueda en España (buscador web) para «custodia de llaves», «guardar llaves de repuesto», «guarda llaves», «dónde dejar llaves de repuesto», «custodia de llaves Airbnb», «me he dejado las llaves dentro de casa».
- Autocompletado público de Google (hl=es, gl=es) para ver **cómo busca la gente** y qué intención tiene cada expresión.
- Competidores visibles: Redkey (redkey.app), Custodiando (custodiando.com), El Sereno Barcelona (elsereno.barcelona), KeyNest España (keynest.com/es), Keycafe (keycafe.com/s/es), artículos de comparadores (roams.es) y el servicio de custodia de llaves de alarmas (Prosegur, Securitas Direct, Verisure).
- Documentación de Google Search Central: contenido útil, títulos y fragmentos, Core Web Vitals (LCP ≤ 2,5 s, INP < 200 ms, CLS < 0,1), datos estructurados de Organization y LocalBusiness, y el fin de los resultados enriquecidos de FAQ (restringidos en 2023 y retirados del todo en mayo de 2026).
- **No hay datos reales de volumen de búsqueda** (no se ha usado Keyword Planner ni otra herramienta de volúmenes). Las prioridades de abajo son relativas, basadas en intención y competencia, no en cifras. No se han inventado volúmenes.

## 2. Palabras clave y prioridad relativa
| Prioridad | Palabra clave | Intención | Por qué |
|---|---|---|---|
| 1 | custodia de llaves / custodia de llaves Madrid | Servicio | Es el término que usan los competidores directos (Redkey, El Sereno, Custodiando). El autocompletado muestra «custodia de llaves madrid», «custodia de llaves viviendas». Parte de las búsquedas son de alarmas (Prosegur, Verisure): hay que dejar claro que es custodia para el propio dueño. |
| 1 | guarda llaves (servicio) | Servicio / marca | Es el nombre del servicio. Ojo: «guarda llaves» a secas suele ser un producto (colgador de pared, IKEA, Leroy Merlin). Por eso siempre va con «servicio», «Madrid» o «custodia». |
| 2 | llave de repuesto (guardar / dónde dejar) | Informativa | «donde dejar llaves de casa», «donde dejar unas llaves en madrid». Buena para contenido de blog. |
| 2 | me he dejado las llaves dentro de casa / me he quedado fuera de casa sin llaves | Problema urgente | Mucho uso, pero hoy lo dominan los cerrajeros. SecurLlave solo sirve a quien **ya** tiene la llave custodiada: usarla como prevención («para que no te pase»), nunca prometer abrir puertas. |
| 3 | entrega de llaves Airbnb / guarda llaves Airbnb / custodia llaves apartamentos | Empresas (alquiler temporal) | KeyNest domina esta búsqueda con páginas específicas. Oportunidad futura: página propia para empresas. |
| 3 | custodia de llaves empresas / gestión de llaves | Empresas | Intención mezclada con armarios y software de gestión de llaves. |
| Evitar | guarda llaves pared, guardallaves con código | Producto | Intención de compra de un objeto, no del servicio. |
| Evitar | copia de llaves, cerrajero | Cerrajería | Fuera del negocio. |

## 3. Cambios aplicados en la web (rama seo/keywords-guarda-llaves)
- `<title>` y meta description de la portada con «Guarda llaves en Madrid» y «custodia», precio desde 7 €/año con IVA incluido.
- H1 único descriptivo: «Guarda llaves en Madrid: tu llave de repuesto, siempre a mano» (antes era un gancho con «200 €» sin palabras clave).
- H2 de secciones con palabras clave en lenguaje natural (cómo funciona, custodia segura, dónde dejar llaves de repuesto, precios, empresas, preguntas frecuentes).
- Open Graph y Twitter alineados con el título; imagen social unificada en `assets/brand/redes-y-opengraph/og-image-securllave.png` y `og:image:alt`.
- `lang="es-ES"` y hreflang `es-ES` + `x-default` (un solo idioma; securllave.es y .app redirigen con 301 a .com).
- Datos estructurados JSON-LD: Organization, WebSite, WebPage, Service con Offer y precios reales (7, 23, 24.90; Empresa sin precio porque es a medida) y FAQPage con las 7 preguntas visibles. Sin valoraciones ni reseñas. Sin el teléfono personal.
- Nueva pregunta visible en el FAQ: «¿Qué hago si me he dejado las llaves dentro de casa?».
- Enlaces internos a la portada y a las páginas legales con las URL limpias (`/`, `/terminos`…) en lugar de `index.html` / `terminos.html`, que hoy responden con redirección 307.
- Textos en inglés visibles corregidos: «B2B» → «empresas», «Hospitality» → «Alojamientos».
- Texto alternativo de los logotipos con «guarda llaves y custodia de llaves en Madrid».
- Retirado del repositorio y de la publicación el vídeo antiguo del hero `assets/media/hero-entrega-punto-neutral.mp4` (2,18 MB, sin uso desde el PR #11). `dist/` pasa de 7,7 MB a 5,5 MB.

## 4. Pendiente fuera de la web (lo hace Nacho)
1. **Google Search Console**: verificar securllave.com (y securllave.es / .app), enviar `https://securllave.com/sitemap.xml`, pedir indexación de la portada tras publicar y revisar «Rendimiento» (consultas reales) a las 4–6 semanas.
2. **Perfil de Empresa en Google**: crear «SecurLlave» como **empresa de servicios locales** (sin mostrar la dirección particular), zona de servicio Madrid, categoría cercana (no «cerrajero»), descripción de guarda llaves, horario, fotos reales y enlace a la web. Pedir reseñas solo a clientes reales; nunca inventarlas.
3. **Coherencia de datos**: mismo nombre, email y zona en web, perfil de Google y directorios.
4. **Enlaces y menciones**: directorios locales de Madrid, asociaciones de administradores de fincas, blogs de alquiler temporal, comunidades de vecinos; colaboraciones con empresas de limpieza o gestión de alquileres.
5. **Contenido (calendario orientativo)**: una guía al mes, por ejemplo «Dónde dejar una llave de repuesto de forma segura», «Qué hacer si te quedas fuera de casa: alternativas», «Cómo entregar llaves a huéspedes de alquiler temporal en Madrid», «Custodia de llaves para personas mayores y sus familias». Cada página nueva necesita su propia URL, título y contenido original.
6. **Medición**: hoy la web no usa analítica (decisión de privacidad). Search Console basta para ver clics e impresiones de Google.
7. **Páginas por intención** (más adelante, con rama + PR): «Custodia de llaves para empresas» y «Guarda llaves para alquiler temporal».

## 5. Reglas que se mantienen
- Nunca «certificado» ni «homologado».
- Nunca reseñas, valoraciones, número de clientes ni testimonios inventados.
- El número personal de Nacho no debe publicarse en ningún sitio; el teléfono público es la línea de empresa +34 747 01 09 21.
- Todo cambio va por rama + PR; nada de push directo a main ni despliegues manuales.

## 6. Rama `seo/custodia-guarda-llaves` (parche SEO de Gemini, aplicado y corregido)
Estrategia: **100 % custodia / guarda llaves / prevención** en Madrid (alcance España). Descartadas: `cerrajero Madrid`, `cerrajero urgente`, `cerrajero 24 horas`, `cerrajero barato`, `abrir puerta`.

### Mapa de URLs indexables
- `/` (`index.html`): `guarda llaves`, `guardar llaves`, `custodia de llaves`, `custodia de llaves Madrid`, `guarda llaves Madrid`, `entrega de llaves airbnb`. Title «Guarda llaves y custodia de llaves en Madrid | SecurLlave», H1 único con «Guarda llaves y custodia de llaves en Madrid».
- `/donde-dejar-llave-de-repuesto` (`donde-dejar-llave-de-repuesto.html`): `dónde dejar llave de repuesto` y prevención.
- `/me-he-dejado-las-llaves-dentro` (`me-he-dejado-las-llaves-dentro.html`): `me he dejado las llaves dentro` (pasos prácticos y prevención).
- `/aviso-legal`, `/privacidad`, `/cookies`, `/terminos`: páginas legales con `<link rel="canonical">`.

Las URLs limpias (sin `.html`) las sirve Workers Static Assets (`html_handling: "auto-trailing-slash"`); Cloudflare no admite rewrites `200` en `_redirects`, por eso no se añaden.

### URLs no indexables
- `/cerrajeros.html` y `/alta-cerrajero.html`: `noindex, nofollow`, redirigidas con 301 a `/`, fuera de `sitemap.xml` y sin enlaces públicos.
- `/gracias.html`: `noindex, follow`, fuera de `sitemap.xml`.

### Checklist
- [x] Rama `seo/custodia-guarda-llaves` desde `main` (sin push directo a `main` ni `wrangler deploy`).
- [x] Sin teléfono antiguo; el público es +34 747 01 09 21.
- [x] `npm test && npm run build` sin errores.
- [ ] Vista previa de Cloudflare revisada antes de fusionar el PR.
