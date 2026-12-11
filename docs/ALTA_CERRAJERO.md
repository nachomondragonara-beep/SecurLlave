# Alta de cerrajero

La página pública es [https://securllave.com/alta-cerrajero](https://securllave.com/alta-cerrajero). No está en el menú principal ni en el sitemap: lleva `noindex` y se comparte por enlace (WhatsApp). El botón «Darme de alta» está en `cerrajeros.html`.

El formulario corto que se llamaba `cerrajero` ya no está en la web. Las altas nuevas van al formulario Netlify **`alta-cerrajero`**.

## Dónde se ven

1. **Netlify Forms**, sitio `securllave`, formulario `alta-cerrajero`. Ahí está el texto y, si el cerrajero los adjuntó, los archivos (alta fiscal o escrituras, póliza y foto).
2. **Hoja de Google**, por el mismo webhook de Apps Script que ya reciben el contacto, la custodia y WhatsApp. El envío usa el contrato de siempre (`tipo: "lead"`) para que no se pierda aunque el script no se haya tocado. El texto completo va en `mensaje` y en `notas`. El canal es `Web Alta cerrajero` y el segmento `Cerrajero (alta)`. Hasta que no se añada la pestaña, esa fila cae en la hoja que el script ya usa. Se puede filtrar por el canal.

Los archivos **no** viajan a Google. En la hoja solo aparece el nombre del archivo y la frase de que el fichero está en Netlify Forms.

## Límite de archivos

Netlify Forms rechaza la petición si pasa de **8 MB** en total, y corta a los 30 segundos. El formulario lo avisa y, en el navegador, no deja pasar de **2 MB por archivo** ni de **6 MB entre los tres**, para dejar sitio al resto del envío. Formatos: PDF, JPG, PNG o WEBP. Un archivo por campo. La documentación es opcional: se puede mandar después por WhatsApp o a info@securllave.com.

Si Netlify no muestra el formulario tras el deploy, en el sitio hay que tener activa la detección de formularios (Forms) y volver a publicar. Sin eso, el `POST` a `/` responde 404 y el alta solo queda en la hoja, sin archivos.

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

- Activar la detección de formularios en Netlify si el formulario `alta-cerrajero` no aparece tras el deploy, y publicar de nuevo.
- Pegar `registrarCerrajero_` en el Apps Script y llamarlo desde `doPost`, sin cortar el `return` de los otros leads.
- Borrar la fila de prueba marcada TEST, en Netlify y en la hoja, cuando ya no haga falta.
- El formulario antiguo `cerrajero` puede seguir listado en Netlify aunque la web ya no lo publique. No llegan altas nuevas por ahí. Se puede archivar en la UI cuando se quiera.
