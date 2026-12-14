# Alta de cerrajero

La página pública es [https://securllave.com/alta-cerrajero](https://securllave.com/alta-cerrajero). No está en el menú principal ni en el sitemap: lleva `noindex` y se comparte por enlace (WhatsApp). El botón «Darme de alta» está en `cerrajeros.html`.

El formulario corto que se llamaba `cerrajero` ya no está en la web. Las altas nuevas (si se reactiva esta página, actualmente retirada de `dist/`) van al endpoint `/api/forms` con nombre **`alta-cerrajero`**.

## Dónde se ven

1. **Cloudflare D1 y R2** (jurisdicción UE `eu`): en la base de datos D1 `securllave-db` (tabla `form_submissions`, filtrando `form_name = 'alta-cerrajero'`) queda el texto y las rutas de archivos, y en el bucket R2 `securllave-uploads` quedan los adjuntos (alta fiscal o escrituras, póliza y foto).
2. **Hoja de Google**, por el mismo webhook de Apps Script que ya reciben el contacto, la custodia y WhatsApp. El envío usa el contrato de siempre (`tipo: "lead"`) para que no se pierda aunque el script no se haya tocado. El texto completo va en `mensaje` y en `notas`. El canal es `Web Alta cerrajero` y el segmento `Cerrajero (alta)`. Hasta que no se añada la pestaña, esa fila cae en la hoja que el script ya usa. Se puede filtrar por el canal.

Los archivos **no** viajan a Google. En la hoja solo aparece el nombre del archivo y la frase de que el fichero está en Cloudflare R2.

## Límite de archivos

Tanto el navegador como el Worker (`/api/forms`) validan que cada archivo no pase de **2 MB** ni de **6 MB entre los tres**. Formatos admitidos: PDF, JPG, PNG o WEBP. Un archivo por campo. La documentación es opcional: se puede mandar después por WhatsApp o a info@securllave.com.

## Pestaña «Cerrajeros» en Apps Script

El JSON que manda la web incluye, además de los campos de siempre, `pestana: "Cerrajeros"` y `marca` (`TEST` o vacío). El script actual no lee esas claves: hay que añadirlas. No hace falta quitar el alta de la hoja de leads; mejor escribir en las dos hasta comprobar que la pestaña nueva se llena.

Pegar esto en el proyecto de Apps Script que ya recibe el webhook, y llamarlo al principio de `doPost`, **después** de leer el JSON y **antes** del `return`:

```javascript
function registrarCerrajero_(data) {
  if (!data) return;
  var esAlta = data.pestana === "Cerrajeros" || data.canal === "Web Alta cerrajero";
  if (!esAlta) return;
  var ss = SpreadsheetApp.getActive();
  var hoja = ss.getSheetByName("Cerrajeros");
  if (!hoja) {
    hoja = ss.insertSheet("Cerrajeros");
    hoja.appendRow(["fecha", "marca", "nombre", "telefono", "email", "empresa", "segmento", "canal", "mensaje"]);
  }
  hoja.appendRow([
    new Date(),
    data.marca || "",
    data.nombre || "",
    data.telefono || "",
    data.email || "",
    data.empresa || "",
    data.segmento || "",
    data.canal || "",
    data.mensaje || data.notas || ""
  ]);
}
```

Dentro de `doPost`, cuando `data` ya es el objeto:

```javascript
registrarCerrajero_(data);
// Seguir con la fila de leads que ya existía. No hacer return aquí.
```

Un envío de prueba lleva `MARCA: TEST` en la primera línea del mensaje y, si se abre la página con `?prueba=1`, el campo `marca` vale `TEST`. Esas filas se pueden borrar.

## Qué tiene que configurar Nacho

- Pegar `registrarCerrajero_` en el Apps Script y llamarlo desde `doPost`, sin cortar el `return` de los otros leads.
- Borrar las filas de prueba marcadas `TEST`, en D1 Studio (`form_submissions`), en R2 (`securllave-uploads`) y en la hoja de Google, cuando ya no hagan falta.
