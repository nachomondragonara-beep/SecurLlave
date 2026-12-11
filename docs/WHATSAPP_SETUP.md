# WhatsApp de SecurLlave: cómo encenderlo

Esta guía es para Nacho. No hace falta saber programar. Los botones de la web ya abren un chat con el 633 654 734 aunque no hagas nada de lo que sigue. El asistente automático (las 5 preguntas y el precio) solo contesta cuando Meta y Netlify están conectados.

Si falta alguna clave, la web sigue igual y la función responde que aún no está configurada. No se cuelga el sitio.

## Qué vas a tener al final

1. Quien pulse WhatsApp en la web entra en un chat con un saludo ya escrito. El saludo de una urgencia es «Hola, me he quedado fuera de casa». El de la custodia es otro. Al final del texto hay un origen, por ejemplo `(origen: inicio-hero)`, para saber qué botón han usado.
2. El asistente hace 5 preguntas, manda dos dibujos (puerta y cerradura), calcula el precio de la web con la hora de Madrid y te pasa el resumen a la misma hoja de Google de los formularios.
3. Si la persona escribe «persona» o «humano», el asistente para. Si contestas tú desde la app de WhatsApp Business (cuando haya coexistencia), también para.

El precio lo calcula así, con IVA incluido, igual que la tabla de la web:

| Caso | Día laborable, 8:00–22:00 | Noche, 22:00–8:00 | Fin de semana y festivo |
| --- | --- | --- | --- |
| Portazo, puerta normal | 89 € | 129 € | 139 € |
| Llave echada, puerta normal | 129 € | 169 € | 169 € |
| Puerta blindada o acorazada | 159 € | 199 € | 199 € |

Si dice «no lo sé» en la puerta, o la llave está rota, perdida o la cerradura girada, no da una cifra: el resumen dice que una persona confirma el precio con las fotos. El desplazamiento si cancelan con el cerrajero ya en la puerta sigue siendo 35 €, y solo se menciona, no se cobra en el chat.

## Antes de tocar el número: la decisión importante

El 633 654 734 hoy se usa en la app WhatsApp Business del teléfono. El asistente de la web habla por la API de Meta (Cloud API), no por la app.

Hay dos caminos. Léelos antes de borrar nada.

### Camino A. Seguir usando la app del teléfono y, además, la API

Meta lo llama coexistencia. El mismo número sirve para la app WhatsApp Business y para la API. El historial se puede conservar. Tú sigues contestando desde el móvil y el asistente contesta por la web. Cuando escribes tú desde la app, el asistente de esa conversación se para.

Meta no deja activar esto desde una app de desarrollador normal. Hace falta un socio que sea Solution Partner o Tech Provider y que ofrezca el alta «WhatsApp Business app» (Embedded Signup). La página oficial es [Onboard WhatsApp Business app users](https://developers.facebook.com/documentation/business-messaging/whatsapp/embedded-signup/onboarding-business-app-users).

Lo que dice Meta, en resumen:

- La app del teléfono tiene que ser WhatsApp Business, versión 2.24.17 o más nueva.
- Al conectar, Meta pide un código en el teléfono y puedes elegir si compartes el historial.
- El número no se vuelve a registrar: ya está registrado.
- Los mensajes que mandes tú desde la app siguen siendo gratis. Los que mande la API se cobran con la tarifa de la API.
- El número, mientras convive con la app, tiene un tope de 20 mensajes por segundo. Para SecurLlave sobra.
- Para desconectar más adelante: en la app, Ajustes, Cuenta, Plataforma comercial, Desconectar. No uses «dar de baja el número» de la API si el número sigue en la app: Meta no lo permite en ese caso.

Esta web no incluye la pantalla de Embedded Signup. Si eliges este camino, el socio te da el identificador del número y un token, y esos dos valores son los que pones en Netlify. El webhook de esta web es el que recibe los mensajes.

### Camino B. Pasar el número solo a la API

Es el camino directo, sin socio. Meta lo explica en [Migrate an existing WhatsApp number](https://developers.facebook.com/docs/whatsapp/cloud-api/get-started/migrate-existing-whatsapp-number-to-a-business-account/) y en [Business phone numbers](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers).

El trato es este:

- Hay que borrar la cuenta de WhatsApp Business de ese número antes de registrarlo en la API. Si no, Meta dice que el número ya está en uso.
- El historial de chats de la app se pierde. Haz una copia antes, desde la propia app (exportar chat), si quieres guardarlo.
- Mientras el número esté solo en la API, no puedes abrir la app WhatsApp Business con el 633 654 734. Las llamadas y los SMS del móvil siguen funcionando: lo que se va es el WhatsApp de ese número.
- Para volver a la app habría que dar de baja el número en la API.
- Las respuestas de una persona, en este camino, no salen del teléfono. Te llega el resumen a la hoja de Google y, si se puede, un WhatsApp a otro número tuyo (el de operador). Contestar al cliente como SecurLlave se hace desde la API o desde la bandeja de Meta, no desde la app.

Recomendación: si quieres seguir contestando desde el móvil el mismo día, usa el camino A. Si puedes atender desde el ordenador y la hoja de Google durante una temporada, el camino B es el que esta guía detalla paso a paso, porque no depende de un socio.

No borres la app hasta tener el webhook verificado con el número de pruebas de Meta. Primero se prueba con el número que regala Meta. El 633 654 734 se mueve al final.

## 1. Cuenta y app en Meta

1. Entra en [developers.facebook.com](https://developers.facebook.com/) con el Facebook que vaya a ser el de la empresa. Si Meta pide una cuenta de Business Manager (ahora cartera comercial), créala a nombre de SecurLlave. El teléfono de contacto puede ser otro distinto del 633 654 734 mientras pruebas.
2. Mis apps, Crear app. Tipo: Empresa (Business). Nombre: SecurLlave. El correo de contacto: info@securllave.com.
3. En el panel de la app, añade el producto WhatsApp.
4. Abre WhatsApp, Inicio rápido (API Setup). Ahí Meta te deja un número de pruebas, un identificador de número de teléfono y un token temporal. El token temporal caduca en unas horas. Sirve para probar hoy. Para dejarlo encendido hace falta un token permanente (paso 4).

Anota, sin pegarlos en un correo ni en el repositorio:

- Identificador del número de teléfono (`phone number ID`). Es un número largo, no es el 633 654 734.
- Token temporal, solo para la prueba de hoy.
- Secreto de la app: Ajustes de la app, Básico, Clave secreta de la app. Pulsa Mostrar. Es `WHATSAPP_APP_SECRET`.

Inventa una frase larga y aleatoria para el token de verificación del webhook, por ejemplo con un generador de contraseñas. Esa frase es `WHATSAPP_VERIFY_TOKEN`. La misma frase se escribe en Meta y en Netlify. No es una clave que te dé Meta: la eliges tú.

## 2. Decirle a Meta dónde estamos

La dirección del webhook, en producción, es:

`https://securllave.com/api/whatsapp`

En WhatsApp, Configuración, Webhook:

1. URL de devolución de llamada: la dirección de arriba.
2. Token de verificación: la frase que inventaste.
3. Pulsa Verificar y guardar. Meta hace una petición y la web tiene que devolverle el mismo código. Si Netlify aún no tiene `WHATSAPP_VERIFY_TOKEN`, falla. Pon primero las variables del paso 3 y vuelve aquí. Hace falta un despliegue nuevo después de guardar las variables: un cambio de variable no entra en la función hasta que el sitio se vuelve a publicar.
4. Suscríbete al campo `messages`. Si más adelante usas la coexistencia, suscríbete también a `smb_message_echoes`, para que el asistente pare cuando contestes desde el teléfono.

La vista previa de un pull request tiene otra dirección (`https://algo--securllave.netlify.app/api/whatsapp`). No la pongas en Meta como webhook definitivo: esa vista usa un almacén distinto y desaparece. El webhook de verdad es el de securllave.com.

## 3. Variables en Netlify

En el sitio de Netlify: Project configuration, Environment variables. Añádelas ahí. No las escribas en `netlify.toml`, ni en el código, ni en un archivo que se suba a GitHub.

Cada una con el ámbito que incluya Functions (en los planes que dejan elegir ámbito). Si no ves ámbitos, el valor por defecto llega a las funciones. Márcalas como secretas.

| Variable | Qué es |
| --- | --- |
| `WHATSAPP_TOKEN` | Token de la app. Primero el temporal, para probar. Luego el permanente del paso 4. |
| `WHATSAPP_PHONE_NUMBER_ID` | El identificador del número, el largo, no el teléfono. |
| `WHATSAPP_VERIFY_TOKEN` | La frase que inventaste. Igual que en Meta. |
| `WHATSAPP_APP_SECRET` | La clave secreta de la app. |
| `OPERATOR_WA_NUMBER` | Tu otro móvil, con prefijo, sin espacios ni signo más: `34` y el número. Ahí llega el resumen. No pongas el 633 654 734: es el número del negocio y no puede avisarse a sí mismo. |

Opcionales, solo si hace falta:

| Variable | Cuándo |
| --- | --- |
| `WHATSAPP_GRAPH_VERSION` | La función llama a la Graph API `v22.0`. Si Meta dice que esa versión ha caducado, pon aquí la que salga en su documentación, por ejemplo `v27.0`, y vuelve a publicar. |
| `APPS_SCRIPT_WEBHOOK` | Solo si cambias la hoja de Google. Si no existe, se usa el webhook que ya tienen los formularios de la web. |

Después de guardar, Deploys, Trigger deploy, Deploy site. Sin ese paso la función sigue con las variables viejas.

## 4. Token que no caduca, y número de pruebas

El token de la pantalla de inicio rápido caduca. Para el día a día:

1. En [business.facebook.com](https://business.facebook.com/), Usuarios del sistema, crea un usuario del sistema con acceso a la app y a la cuenta de WhatsApp.
2. Genera un token con el permiso `whatsapp_business_messaging`. No le pongas caducidad si Meta lo permite.
3. Sustituye `WHATSAPP_TOKEN` en Netlify y vuelve a publicar. Tira el token temporal.

Números de prueba: en API Setup, «Para», añade tu móvil personal. Meta te manda un código. Hasta que ese móvil no está en la lista, el número de pruebas no le habla. Puedes tener hasta cinco. Sirven para ensayar las 5 preguntas sin tocar el 633 654 734.

Cuando el ensayo te convenza, añade el número real (camino B) o pega el identificador que te dé el socio (camino A) en `WHATSAPP_PHONE_NUMBER_ID`, cambia el token si es otro, y publica otra vez.

En el camino B, al añadir el 633 654 734, Meta manda un SMS o una llamada con un código. El número tiene que poder recibirla. Pon también el PIN de verificación en dos pasos y apúntalo fuera del ordenador de trabajo: hace falta para cambiar ajustes o para sacar el número.

El nombre visible que apruebe Meta puede ser SecurLlave. La web y la descripción pueden apuntar a https://securllave.com.

## 5. Cómo probar que las 5 preguntas funcionan

Desde un móvil que esté en la lista de pruebas, escribe al número de pruebas (o al 633 654 734 cuando ya esté conectado):

«Hola, me he quedado fuera de casa.»

Tiene que llegar, en este orden:

1. Un saludo con la información básica de datos y el enlace a la privacidad.
2. Una lista con las zonas de Madrid Norte y «Otra».
3. Tres botones: cerrada de golpe, llave echada, rota o perdida.
4. Un dibujo de las puertas y una lista: normal, blindada, acorazada, no lo sé.
5. Te pide la foto de tu puerta. Puedes pulsar «No puedo».
6. Un dibujo de la cerradura y te pide esa foto. También vale «No puedo».
7. Ahora mismo, o a una hora, y después tu nombre. Te recuerda esperar en un sitio seguro.
8. El resumen, el precio con IVA, la frase de que el precio solo cambia si la puerta no coincide con las fotos, y los enlaces a términos y privacidad.

Escribe «persona» en cualquier momento. Tiene que parar y no hacer la pregunta siguiente. «seguir» lo reanuda.

En la hoja de Google de los formularios tiene que aparecer una fila con canal «WhatsApp bot», tu nombre, el precio y los identificadores de las fotos. Esos identificadores no son enlaces públicos: con el token se pueden pedir a Meta, y caducan. La foto no se publica en la web.

El aviso a `OPERATOR_WA_NUMBER` solo llega si ese móvil ha escrito al número del negocio en las últimas 24 horas. Si no, Meta lo rechaza y no pasa nada: la hoja de Google es el aviso que no depende de esa ventana. Para abrir la ventana, escribe tú una vez desde el móvil de operador al número del negocio.

En el ordenador, quien tenga el repositorio puede simular los mensajes sin Meta:

```bash
npm test
npm run simulate
```

`npm test` también se ejecuta en cada publicación de Netlify. Si los tests fallan, el sitio no se publica.

## 6. Qué cuesta

Fuente: [Pricing on the WhatsApp Business Platform](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing), consultada el 11 de diciembre de 2026. La tarjeta de tarifas en euros vigente desde el 1 de octubre de 2026 está enlazada en esa página («EUR list rates»).

Desde el 1 de julio de 2025 Meta no cobra «conversaciones»: cobra cada mensaje que la empresa entrega al cliente. Lo que el cliente te escribe no se cobra.

Los mensajes de este asistente (texto, botones, listas y las dos imágenes) son mensajes de servicio: no son plantillas de marketing. Solo se pueden enviar durante las 24 horas que se abren cada vez que la persona escribe. Por eso el asistente no escribe el primero: espera a que alguien abra el chat desde la web o desde su móvil.

Desde el 1 de octubre de 2026, cada número de teléfono del negocio tiene 1.000 mensajes de servicio gratis al mes. No se acumulan: el día 1 del mes (hora de la cuenta de WhatsApp) vuelven a 1.000. A partir del mensaje 1.001 se cobra la tarifa del país del cliente.

Para un móvil de España (+34), en la tarjeta en euros vigente el 1 de octubre de 2026, el mensaje de servicio entregado cuesta 0,0166 €. El de utilidad y el de autenticación cuestan lo mismo en esa tarjeta. El de marketing cuesta 0,0585 €. Este asistente no manda marketing.

Una urgencia completa son del orden de 10 a 14 mensajes nuestros (saludo, preguntas, dos dibujos y el resumen). Con los 1.000 gratis salen unas 70 u 80 urgencias al mes sin coste de Meta, y después unos 0,20 € por urgencia si son 12 mensajes. Meta puede cambiar la tarifa el día 1 de cada trimestre, avisando al menos con un mes para un cambio de tarifa. La página de precios es la que manda, no esta guía.

Si no hay una forma de pago en la cuenta de WhatsApp, Meta entrega los mensajes gratis del mes y deja de entregarlos al pasar de 1.000. Conviene poner una tarjeta en Facturación antes de que eso pase. Los mensajes de servicio de una ONG o una administración pueden quedar exentos; SecurLlave no entra en esa excepción.

Los dibujos salen de `https://securllave.com/img/whatsapp/puertas.png` y `cerraduras.png`. Son esquemas hechos para esta web, no fotos de producto. Meta tiene que poder abrirlos por HTTPS. Si cambias de dominio, el asistente usa el dominio de la petición.

## 7. Si algo no responde

- La web abre WhatsApp pero nadie contesta dentro del chat: faltan variables, el token ha caducado o el webhook no está suscrito a `messages`. En Netlify, Functions, `whatsapp`, mira el último error. Un 503 «whatsapp_not_configured» es que falta una variable. Un 403 es que el secreto o el token de verificación no coinciden.
- Meta no verifica el webhook: la URL tiene que ser exactamente `https://securllave.com/api/whatsapp`, con el sitio ya publicado después de guardar `WHATSAPP_VERIFY_TOKEN`.
- El cliente no recibe el dibujo: abre en el navegador las dos direcciones `/img/whatsapp/`. Tienen que verse sin contraseña.
- La hoja no recibe el resumen: el formulario normal de la web sigue usando el mismo webhook. Si el formulario llega y el WhatsApp no, mira el log de la función. El cliente sí recibe el precio aunque la hoja falle.
- Quieres apagar solo el asistente y dejar los botones: borra `WHATSAPP_TOKEN` en Netlify y publica. Los enlaces de la web no dependen de esa variable.

No hace falta mezclar este cambio con la rama principal hasta que el ensayo con el número de pruebas te convenza. El código puede estar publicado: sin las variables, el asistente no contesta y la web sigue.
