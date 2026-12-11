# WhatsApp de SecurLlave: cómo encenderlo

Esta guía es para Nacho. No hace falta saber programar. Los botones de la web ya abren un chat. Hoy ese chat es el 633 654 734. El asistente irá en un número nuevo, un prepago de Digi, conectado directo a la API de Meta. El asistente automático (las 5 preguntas y el precio) solo contesta cuando Meta y Netlify están conectados.

Si falta alguna clave, la web sigue igual y la función responde que aún no está configurada. No se cuelga el sitio.

## Qué vas a tener al final

1. Quien pulse WhatsApp en la web entra en un chat con un saludo ya escrito. El saludo de una urgencia es «Hola, me he quedado fuera de casa». El de la custodia es otro. Al final del texto hay un origen, por ejemplo `(origen: inicio-hero)`, para saber qué botón han usado.
2. El asistente hace 5 preguntas, manda dos dibujos (puerta y cerradura), calcula el precio de la web con la hora de Madrid y te pasa el resumen a la misma hoja de Google de los formularios.
3. Si la persona escribe «persona» o «humano», el asistente para. El resumen queda en la hoja de Google.

El precio lo calcula así, con IVA incluido, igual que la tabla de la web:

| Caso | Día laborable, lunes a viernes 8:00–20:00 | Noche, fin de semana o festivo |
| --- | --- | --- |
| Puerta cerrada de golpe | 105 € | 165 € |
| Puerta cerrada con llave | 199 € | 225 € |
| Puerta acorazada | 249 € | 325 € |

La noche es de 20:00 a 8:00 y vale lo mismo que el fin de semana y el festivo. Una puerta blindada usa la tarifa de la acorazada. Si dice «no lo sé», o la llave está rota, perdida o la cerradura girada, no da una cifra: una persona confirma el precio con las fotos. La salida fallida, si no se puede hacer el trabajo o si cancelan con el cerrajero ya de camino, son 45 €, IVA incluido, y solo se menciona.

## El número que ve la web

El 633 654 734 se queda en el teléfono, con la app de WhatsApp que ya usas. No lo muevas a la API y no hace falta un socio ni la opción de coexistencia de Meta (esa opción junta la app y la API en el mismo número; aquí no la usamos).

El asistente y los botones de la web irán a un SIM nuevo de Digi, prepago, registrado directo en la API de Meta (Cloud API). Hasta que ese número exista, la web sigue enseñando el 633 654 734.

Todos los enlaces de WhatsApp, el botón flotante y el texto visible salen del mismo sitio. Para cambiarlo hay dos formas, y con una basta:

1. Una línea en `lib/whatsapp/phone.mjs`:

   `export const WHATSAPP_PUBLIC_NUMBER = "34XXXXXXXXX";`

   Solo dígitos, con el 34, sin espacios ni signo más. Publica el sitio después.

2. Sin tocar el código: en Netlify, la variable `WHATSAPP_PUBLIC_NUMBER` con el mismo formato. Márcala en los ámbitos **Builds** (para los enlaces y el texto de la web) y **Functions** (para el «llama al …» del asistente). Vuelve a publicar. Una variable guardada no entra hasta el siguiente deploy.

Si pones la variable y también cambias la línea, gana la variable.

## Primero el número de pruebas, luego el SIM

No registres el SIM de Digi el primer día. Meta, al añadir WhatsApp a la app, te deja un número de pruebas ya conectado a la API. Con ese número ensayas las 5 preguntas. No toca el 633 654 734 ni gasta el SIM.

En la pantalla API Setup, en «Para» (To), añade tu móvil personal. Meta te manda un código para confirmarlo. Puedes tener hasta 5 móviles de prueba. Hasta que el tuyo no está en esa lista, el número de pruebas no le habla.

Cuando las 5 preguntas te convenzan, pasas al SIM nuevo. El número de pruebas se puede quedar para seguir ensayando.

## 1. Cuenta y app en Meta

1. Entra en [developers.facebook.com](https://developers.facebook.com/) con el Facebook de la empresa. Si Meta pide una cartera comercial (Business Manager), créala a nombre de SecurLlave. El teléfono de contacto de esa cuenta puede ser el tuyo personal: no hace falta el SIM nuevo todavía.
2. Mis apps, Crear app. Tipo: Empresa (Business). Nombre: SecurLlave. El correo de contacto: info@securllave.com.
3. En el panel de la app, añade el producto WhatsApp.
4. Abre WhatsApp, Inicio rápido (API Setup). Ahí Meta te deja un número de pruebas, un identificador de número de teléfono y un token temporal. El token temporal caduca en unas horas. Sirve para probar hoy. Para dejarlo encendido hace falta un token permanente (paso 4).

Anota, sin pegarlos en un correo ni en el repositorio:

- Identificador del número de teléfono (`phone number ID`). Es un número largo. No es el teléfono que marca la gente, ni el 633 654 734, ni el SIM de Digi.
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
4. Suscríbete al campo `messages`.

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
| `OPERATOR_WA_NUMBER` | Tu móvil personal, con prefijo, sin espacios ni signo más. Ahí llega el resumen. No pongas el número del negocio: no puede avisarse a sí mismo. |

`WHATSAPP_PUBLIC_NUMBER` no es un secreto: el número sale escrito en la página. No la marques como secreta. Si la usas, pon el mismo valor en Builds y en Functions. Si no la pones, manda la línea de `lib/whatsapp/phone.mjs`.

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

Con el número de pruebas ya puedes hacer el ensayo del apartado 5. Cuando salga bien, registra el SIM de Digi así. Meta lo explica en [Business phone numbers](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/phone-numbers). No hace falta un proveedor intermedio.

1. Compra el prepago de Digi. Tiene que poder recibir un SMS o una llamada de verificación. No abras WhatsApp en ese SIM. Si alguien lo activó en la app, borra esa cuenta de WhatsApp antes de registrarlo: un número que ya está en WhatsApp no entra en la API.
2. En API Setup, añade el número. Meta manda el código al SIM. Escríbelo ahí.
3. Pon un PIN de verificación en dos pasos y apúntalo fuera del ordenador. Hace falta para cambiar ajustes o para sacar el número más adelante.
4. Copia el `phone number ID` nuevo a `WHATSAPP_PHONE_NUMBER_ID`.
5. Cambia el número público (la línea del código o `WHATSAPP_PUBLIC_NUMBER`) y publica otra vez. A partir de ese deploy, los botones, el botón flotante y el teléfono escrito en la web son el SIM nuevo.
6. El SIM sigue valiendo para llamadas y SMS normales. No podrás usar la app WhatsApp con ese número mientras esté en la API. Te enteras de cada aviso por la hoja de Google y, si cabe, por el WhatsApp de `OPERATOR_WA_NUMBER`.

El nombre visible que apruebe Meta puede ser SecurLlave. La web y la descripción pueden apuntar a https://securllave.com.

## 5. Cómo probar que las 5 preguntas funcionan

Desde un móvil que esté en la lista de pruebas (hasta 5), escribe al número de pruebas. Cuando el SIM de Digi ya esté conectado y la web publique ese número, el mismo ensayo vale escribiendo al SIM:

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

Cada número del negocio tiene 1.000 mensajes de servicio gratis al mes. No se acumulan: el día 1 (hora de la cuenta de WhatsApp) vuelven a 1.000. El número de pruebas y el SIM de Digi cuentan cada uno los suyos. A partir del mensaje 1.001 se cobra la tarifa del país del cliente.

Desde el 1 de octubre de 2026 Meta pide una forma de pago en la cuenta. Sin tarjeta, entrega los 1.000 gratis y deja de entregar al pasar de ahí. Conviene poner la tarjeta en Facturación antes de ese momento, o en cuanto el SIM empiece a recibir avisos de verdad.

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
