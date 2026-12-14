/** Textos y mensajes de la API de WhatsApp. Los títulos caben en los límites de Meta. */

import {
  CUSTODY_DELIVERY_EUR,
  CUSTODY_MONTHS,
  PLAN_BASICO_EUR,
  PLAN_INTERMEDIO_EUR,
  formatEsAmount,
} from "../precios.mjs";

export const SITE = "https://securllave.com";

export const PRIVACY = [
  "Información básica sobre protección de datos.",
  "Responsable: Ignacio Mondragón Ara (SecurLlave), info@securllave.com.",
  "Finalidad: darte el precio y, si sigues, preparar el aviso a un cerrajero.",
  "Datos: tu número de WhatsApp, tus respuestas, tu nombre y las fotos de la puerta y de la cerradura.",
  "Base: medidas precontractuales, porque lo pides tú.",
  "Destinatarios: Meta (este chat), Cloudflare (guarda en qué pregunta vamos) y Google (una copia del resumen).",
  "Derechos: acceso, rectificación, supresión, oposición, limitación y portabilidad, y reclamación ante la AEPD.",
  `Detalle: ${SITE}/privacidad`,
].join(" ");

export function withPrivacy(lead) {
  return `${lead}\n\n${PRIVACY}`;
}

export const GREETING_LEAD =
  "Hola, soy el asistente de SecurLlave. Te hago 5 preguntas y te digo el precio cerrado, con IVA, antes de que salga nadie. Si quieres una persona, escribe «persona».";

export function pauseText(display) {
  return `De acuerdo. Paro las preguntas y te atiende una persona. También puedes llamar al ${display}. Si quieres que vuelva el asistente, escribe «seguir».`;
}

export function outOfZoneText(display) {
  return `Ahora mismo solo salimos en Madrid Norte: Sanchinarro, Hortaleza, Las Tablas, Barrio del Pilar, Alcobendas, San Sebastián de los Reyes y La Moraleja. Si estás justo en el límite, llama al ${display} y te decimos si podemos ir. Si no es ninguna de esas zonas, lo sentimos: no salimos.`;
}

export const CUSTODY_LEAD =
  `Hola. Guardamos la copia de llave que ya tienes sin la dirección de tu casa, con recogida y entrega en un Punto Neutral que eliges tú y validación con PIN. El Plan Básico son ${PLAN_BASICO_EUR} € al año (1 llave durante ${CUSTODY_MONTHS} meses), el Plan Intermedio ${PLAN_INTERMEDIO_EUR} € al año (de 2 a 5 llaves) y el Plan Empresa es a medida. El envío urgente aparte por uso son ${formatEsAmount(CUSTODY_DELIVERY_EUR)} €, pensado para unos 45 minutos desde que sale el mensajero. Una persona te escribe para coordinar la recogida en Punto Neutral. También puedes solicitarlo en https://securllave.com/#alta-custodia`;

export const LOCKSMITH_LEAD =
  "Hola. Si eres cerrajero, cobras tu tarifa íntegra, sin comisiones. SecurLlave cobra al cliente y te paga a ti. Los avisos llegan filtrados por WhatsApp, con fotos, y pagas cero por cada aviso. Puedes dejar tus datos en https://securllave.com/cerrajeros";

export const ZONES = [
  { id: "sanchinarro", title: "Sanchinarro", description: "Madrid", match: "sanchinarro", codes: ["28050"] },
  { id: "hortaleza", title: "Hortaleza", description: "Madrid", match: "hortaleza", codes: ["28033", "28042", "28043"] },
  { id: "las_tablas", title: "Las Tablas", description: "Madrid", match: "las tablas", codes: ["28050"] },
  { id: "pilar", title: "Barrio del Pilar", description: "Madrid", match: "barrio del pilar", codes: ["28029"] },
  { id: "alcobendas", title: "Alcobendas", description: "Municipio", match: "alcobendas", codes: ["28100", "28108"] },
  { id: "ssreyes", title: "SS. de los Reyes", description: "San Sebastián de los Reyes", match: "san sebastian", codes: ["28701", "28702", "28703", "28706", "28707", "28708", "28709"] },
  { id: "moraleja", title: "La Moraleja", description: "Alcobendas", match: "moraleja", codes: ["28109"] },
  { id: "otra", title: "Otra", description: "Fuera de estas zonas", match: "otra", codes: [] },
];

export const INCIDENTS = [
  { id: "portazo", title: "Cerrada de golpe", label: "Puerta cerrada de golpe, sin la llave echada" },
  { id: "llave", title: "Llave echada", label: "Llave echada por dentro" },
  { id: "rota", title: "Rota o perdida", label: "Llave rota o perdida" },
];

export const DOORS = [
  { id: "normal", title: "Normal", label: "Puerta normal" },
  { id: "blindada", title: "Blindada", label: "Puerta blindada" },
  { id: "acorazada", title: "Acorazada", label: "Puerta acorazada" },
  { id: "nose", title: "No lo sé", label: "No lo sabe" },
];

export function textMsg(body) {
  return { type: "text", text: { body } };
}

export function imageMsg(link, caption) {
  return { type: "image", image: { link, caption } };
}

export function buttons(body, items) {
  return {
    type: "interactive",
    interactive: {
      type: "button",
      body: { text: body },
      action: {
        buttons: items.map((item) => ({
          type: "reply",
          reply: { id: item.id, title: item.title },
        })),
      },
    },
  };
}

export function listMsg(body, button, sectionTitle, rows) {
  return {
    type: "interactive",
    interactive: {
      type: "list",
      body: { text: body },
      action: {
        button,
        sections: [{ title: sectionTitle, rows }],
      },
    },
  };
}

export function assetUrl(origin, file) {
  const base = String(origin || SITE).replace(/\/$/, "");
  return `${base}/img/whatsapp/${file}`;
}

export function q1Message() {
  return listMsg(
    "1/5. ¿Dónde estás? Elige el barrio de Madrid Norte. Si no sale en la lista, escribe el barrio o el código postal.",
    "Elegir zona",
    "Madrid Norte",
    ZONES.map((z) => ({
      id: `zona_${z.id}`,
      title: z.title,
      description: z.description,
    })),
  );
}

export function q2Message() {
  return buttons(
    "2/5. ¿Qué ha pasado?",
    INCIDENTS.map((item) => ({ id: `inc_${item.id}`, title: item.title })),
  );
}

export function q3Image(origin) {
  return imageMsg(
    assetUrl(origin, "puertas.png"),
    "Compara tu puerta con el dibujo: normal, blindada o acorazada. Es un esquema nuestro, no una foto de un modelo.",
  );
}

export function q3Message() {
  return listMsg(
    "3/5. ¿Cómo es tu puerta? Mírala al lado del dibujo y elige.",
    "Elegir puerta",
    "Tipo de puerta",
    DOORS.map((d) => ({ id: `puerta_${d.id}`, title: d.title })),
  );
}

export function q3PhotoMessage() {
  return buttons(
    "Ahora envíame una foto de tu puerta, de frente, para compararla con el dibujo. Si no puedes, pulsa el botón.",
    [{ id: "foto_no", title: "No puedo" }],
  );
}

export function q4Image(origin) {
  return imageMsg(
    assetUrl(origin, "cerraduras.png"),
    "Tipos de cerradura, en esquema. La foto hay que hacerla de frente y de cerca, como marca la flecha.",
  );
}

export function q4PhotoMessage() {
  return buttons(
    "4/5. Envíame una foto de la cerradura, de cerca y de frente. Si no puedes, pulsa el botón.",
    [{ id: "foto_no", title: "No puedo" }],
  );
}

export function q5WhenMessage() {
  return buttons(
    "5/5. ¿Cuándo te contactamos? Espera en un lugar seguro mientras tanto: si el rellano no lo es, quédate donde haya gente.",
    [
      { id: "cuando_ahora", title: "Ahora mismo" },
      { id: "cuando_luego", title: "A una hora" },
    ],
  );
}

export function q5TimeMessage() {
  return textMsg("¿A qué hora te va bien? Escríbela, por ejemplo 18:30 o mañana a las 9.");
}

export function q5NameMessage() {
  return textMsg("¿Cómo te llamas? Con el nombre basta.");
}

export function interactiveLimitErrors(message) {
  const errors = [];
  const interactive = message.interactive;
  if (!interactive) return errors;
  const len = (value) => [...String(value || "")].length;
  if (interactive.type === "button") {
    const items = interactive.action.buttons;
    if (items.length < 1 || items.length > 3) errors.push(`botones: ${items.length}`);
    for (const item of items) {
      if (len(item.reply.title) > 20) errors.push(`título botón «${item.reply.title}»`);
      if (len(item.reply.id) > 256) errors.push(`id botón ${item.reply.id}`);
    }
  }
  if (interactive.type === "list") {
    if (len(interactive.action.button) > 20) errors.push("botón de la lista");
    const rows = interactive.action.sections.flatMap((s) => s.rows);
    if (rows.length < 1 || rows.length > 10) errors.push(`filas: ${rows.length}`);
    for (const section of interactive.action.sections) {
      if (len(section.title) > 24) errors.push(`sección «${section.title}»`);
    }
    for (const row of rows) {
      if (len(row.title) > 24) errors.push(`fila «${row.title}»`);
      if (len(row.description) > 72) errors.push(`descripción «${row.description}»`);
    }
  }
  if (len(interactive.body?.text) > 1024) errors.push("cuerpo largo");
  return errors;
}
