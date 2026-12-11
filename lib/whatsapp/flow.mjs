import { CALLOUT_EUR } from "../precios.mjs";
import { whatsappIdentity } from "./phone.mjs";
import { bandPhrase, parseWhen, quoteCase } from "./time.mjs";
import {
  CUSTODY_LEAD,
  DOORS,
  GREETING_LEAD,
  INCIDENTS,
  LOCKSMITH_LEAD,
  outOfZoneText,
  pauseText,
  SITE,
  ZONES,
  q1Message,
  q2Message,
  q3Image,
  q3Message,
  q3PhotoMessage,
  q4Image,
  q4PhotoMessage,
  q5NameMessage,
  q5TimeMessage,
  q5WhenMessage,
  textMsg,
  withPrivacy,
} from "./messages.mjs";

const TERMINAL = new Set(["done", "custody", "locksmith", "out_of_zone"]);

export function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim();
}

export function wantsHuman(text) {
  return /\b(persona|humano|humana|operador|operadora)\b/.test(normalize(text));
}

export function wantsResume(text) {
  return /^(seguir|bot|asistente)$/.test(normalize(text));
}

export function detectIntent(text) {
  const t = normalize(text);
  if (/\b(custodia|copia de( la| mi)? llave|guardar)\b/.test(t) && !/fuera de casa|quedado fuera/.test(t)) {
    return "custody";
  }
  if (/soy cerrajero|de la red|unirme a la red/.test(t)) return "locksmith";
  return "lockout";
}

export function isNewLockout(text) {
  return /quedado fuera|fuera de casa|portazo/.test(normalize(text));
}

function emptyAnswers() {
  return {
    zoneId: null,
    zoneLabel: null,
    incidentId: null,
    incidentLabel: null,
    doorId: null,
    doorLabel: null,
    doorMediaId: null,
    doorPhotoSkipped: false,
    lockMediaId: null,
    lockPhotoSkipped: false,
    whenMode: null,
    whenText: null,
    whenAt: null,
    name: null,
  };
}

export function freshState(waId, profileName, now) {
  const iso = now.toISOString();
  return {
    v: 1,
    waId,
    profileName: profileName || "",
    step: "q1",
    mode: "lockout",
    paused: false,
    greeted: false,
    answers: emptyAnswers(),
    quote: null,
    seenIds: [],
    tries: 0,
    createdAt: iso,
    updatedAt: iso,
    handedOff: false,
    noteSent: false,
  };
}

export function messagePlain(message) {
  return String(message.interactiveTitle || message.text || "").trim();
}

export function matchZone(text, interactiveId) {
  if (interactiveId && interactiveId.startsWith("zona_")) {
    const id = interactiveId.slice(5);
    const zone = ZONES.find((z) => z.id === id);
    return zone ? { zone } : null;
  }
  const t = normalize(text);
  if (!t) return null;
  if (/^otra\b/.test(t) || t.includes("fuera de madrid") || t === "fuera") {
    return { zone: ZONES.find((z) => z.id === "otra") };
  }
  const code = t.match(/\b(\d{5})\b/);
  if (code) {
    const hits = ZONES.filter((z) => z.codes.includes(code[1]));
    if (hits.length === 1) return { zone: hits[0] };
    if (hits.length > 1) return { ambiguous: hits, code: code[1] };
  }
  for (const zone of ZONES) {
    if (zone.id === "otra") continue;
    const needle = normalize(zone.match);
    if (t.includes(needle)) return { zone };
    if (zone.id === "ssreyes" && (t.includes("sebastian de los reyes") || t.includes("ss de los reyes") || t.includes("ss. de los reyes"))) {
      return { zone };
    }
    if (zone.id === "pilar" && /\bpilar\b/.test(t)) return { zone };
  }
  return null;
}

function matchIncident(text, interactiveId) {
  if (interactiveId && interactiveId.startsWith("inc_")) {
    return INCIDENTS.find((item) => item.id === interactiveId.slice(4)) || null;
  }
  const t = normalize(text);
  if (!t) return null;
  if (/girad|cilindro girado/.test(t) && !/echada/.test(t)) {
    return { id: "rota", title: "Rota o perdida", label: "Cerradura girada" };
  }
  if (/rot[oa]|partido|perdid/.test(t)) return INCIDENTS.find((item) => item.id === "rota");
  if (/echada|por dentro/.test(t)) return INCIDENTS.find((item) => item.id === "llave");
  if (/golpe|portazo|sin llave/.test(t)) return INCIDENTS.find((item) => item.id === "portazo");
  return null;
}

function matchDoor(text, interactiveId) {
  if (interactiveId && interactiveId.startsWith("puerta_")) {
    return DOORS.find((item) => item.id === interactiveId.slice(7)) || null;
  }
  const t = normalize(text);
  if (!t) return null;
  if (/no lo se|nose|ni idea/.test(t)) return DOORS.find((item) => item.id === "nose");
  if (/acoraz/.test(t)) return DOORS.find((item) => item.id === "acorazada");
  if (/blind/.test(t)) return DOORS.find((item) => item.id === "blindada");
  if (/normal|estandar|sencilla|madera/.test(t)) return DOORS.find((item) => item.id === "normal");
  return null;
}

function cannotPhoto(message) {
  if (message.interactiveId === "foto_no") return true;
  return /\bno puedo\b|\bno puedo hacer\b|\bahora no\b/.test(normalize(messagePlain(message)));
}

function ask(step, origin) {
  if (step === "q1") return [q1Message()];
  if (step === "q2") return [q2Message()];
  if (step === "q3_type") return [q3Image(origin), q3Message()];
  if (step === "q3_photo") return [q3PhotoMessage()];
  if (step === "q4_photo") return [q4Image(origin), q4PhotoMessage()];
  if (step === "q5_when") return [q5WhenMessage()];
  if (step === "q5_time") return [q5TimeMessage()];
  if (step === "q5_name") return [q5NameMessage()];
  return [];
}

function serviceLine(state, quote) {
  const door = state.answers.doorId;
  if (quote.needsHuman) {
    if (quote.reason === "puerta_desconocida") {
      return "No has podido decir el tipo de puerta. Una persona confirma el precio cerrado con las fotos, antes de que salga nadie.";
    }
    return "Con una llave rota o perdida, la cerradura puede estar girada o dañada. Una persona confirma el precio cerrado con las fotos, antes de que salga nadie.";
  }
  if (door === "acorazada" || door === "blindada") {
    const nombre = door === "blindada" ? "Puerta blindada. Aplicamos la tarifa de puerta acorazada." : "Puerta acorazada.";
    return `${nombre} Precio cerrado: ${quote.amount} €, IVA incluido.`;
  }
  if (quote.service === "llave_echada") {
    return `Llave echada, puerta normal. Precio cerrado: ${quote.amount} €, IVA incluido.`;
  }
  return `Portazo, puerta normal. Precio cerrado: ${quote.amount} €, IVA incluido.`;
}

export function summaryText(state, quote, display) {
  const a = state.answers;
  const lines = [
    `Resumen para ${a.name}.`,
    `Zona: ${a.zoneLabel}.`,
    `Qué ha pasado: ${a.incidentLabel}.`,
    `Puerta: ${a.doorLabel}.`,
    `Foto de la puerta: ${a.doorMediaId ? "recibida" : "no ha podido enviarla"}.`,
    `Foto de la cerradura: ${a.lockMediaId ? "recibida" : "no ha podido enviarla"}.`,
    `Cuándo: ${a.whenText}.`,
    "",
    serviceLine(state, quote),
    bandPhrase(quote.band),
    "",
    "El precio solo cambia si la puerta no coincide con las fotos, y lo aceptas antes de que empiece el trabajo.",
    `Salida fallida: ${CALLOUT_EUR} €, IVA incluido, si no se puede hacer el trabajo o si cancelas cuando el cerrajero ya va de camino. Si cancelas antes de que salga, no pagas ese desplazamiento.`,
    `Términos: ${SITE}/terminos`,
    `Privacidad: ${SITE}/privacidad`,
    "",
    `Una persona de SecurLlave revisa esto y te escribe. Si quieres hablar ya, escribe «persona» o llama al ${display}. Espera en un lugar seguro.`,
  ];
  return lines.join("\n");
}

function go(state, step) {
  state.step = step;
  state.tries = 0;
}

function remind(state, origin, extra) {
  state.tries += 1;
  const replies = [];
  if (extra) replies.push(textMsg(extra));
  else replies.push(textMsg("No he entendido esa respuesta. Te repito la pregunta."));
  replies.push(...ask(state.step, origin));
  return replies;
}

function acceptWhen(state, whenText, whenAt) {
  state.answers.whenText = whenText;
  state.answers.whenAt = whenAt;
  go(state, "q5_name");
  return [q5NameMessage()];
}

function displayOf(ctx) {
  return ctx?.phoneDisplay || whatsappIdentity().display;
}

function closeTriage(state, now, origin, display) {
  const at = state.answers.whenAt ? new Date(state.answers.whenAt) : now;
  const quote = quoteCase({
    incidentId: state.answers.incidentId,
    doorId: state.answers.doorId,
    at,
    zoneId: state.answers.zoneId,
  });
  state.quote = {
    needsHuman: quote.needsHuman,
    amount: quote.amount,
    service: quote.service,
    reason: quote.reason,
    kind: quote.band.kind,
    vatIncluded: true,
  };
  go(state, "done");
  return {
    replies: [textMsg(summaryText(state, quote, display))],
    handoff: { evento: "triaje" },
  };
}

/**
 * Un mensaje del cliente entra, sale el estado nuevo y los mensajes a enviar.
 * No llama a la red: eso lo hace el webhook.
 */
export function advance(previous, message, ctx) {
  const now = ctx.now instanceof Date ? ctx.now : new Date(ctx.now);
  const origin = ctx.origin || SITE;
  const display = displayOf(ctx);
  if (previous && message.id && previous.seenIds?.includes(message.id)) {
    return { state: previous, replies: [], handoff: null, duplicate: true };
  }

  let state = previous ? structuredClone(previous) : freshState(message.from, message.profileName, now);
  if (message.id) state.seenIds = [...(state.seenIds || []), message.id].slice(-40);
  state.updatedAt = now.toISOString();
  if (message.profileName) state.profileName = message.profileName;
  if (!state.answers) state.answers = emptyAnswers();

  const text = messagePlain(message);
  const picked = message.interactiveId || null;

  if (wantsHuman(text)) {
    const first = !state.greeted;
    state.greeted = true;
    state.paused = true;
    const body = first ? withPrivacy(pauseText(display)) : pauseText(display);
    return { state, replies: [textMsg(body)], handoff: { evento: "pausa", inbound: text }, duplicate: false };
  }

  if (state.paused) {
    if (wantsResume(text)) {
      state.paused = false;
      return {
        state,
        replies: [textMsg("Sigo yo. Retomamos la pregunta en la que estábamos."), ...ask(state.step, origin)],
        handoff: null,
        duplicate: false,
      };
    }
    return {
      state,
      replies: [],
      handoff: { evento: "mensaje_en_pausa", inbound: text || message.type },
      duplicate: false,
    };
  }

  if (TERMINAL.has(state.step) && isNewLockout(text)) {
    const restarted = freshState(state.waId, state.profileName, now);
    restarted.seenIds = state.seenIds;
    restarted.createdAt = state.createdAt;
    restarted.greeted = true;
    restarted.step = "q1";
    return {
      state: restarted,
      replies: [textMsg("Vamos con la urgencia. Son 5 preguntas y te digo el precio cerrado, con IVA."), q1Message()],
      handoff: null,
      duplicate: false,
    };
  }

  if (!state.greeted) {
    state.greeted = true;
    const intent = detectIntent(text);
    if (intent === "custody") {
      state.mode = "custody";
      state.step = "custody";
      return { state, replies: [textMsg(withPrivacy(CUSTODY_LEAD))], handoff: { evento: "custodia", inbound: text }, duplicate: false };
    }
    if (intent === "locksmith") {
      state.mode = "locksmith";
      state.step = "locksmith";
      return { state, replies: [textMsg(withPrivacy(LOCKSMITH_LEAD))], handoff: { evento: "cerrajero", inbound: text }, duplicate: false };
    }
    const zoneHit = matchZone(text, picked);
    if (zoneHit?.zone?.id === "otra") {
      state.answers.zoneId = "otra";
      state.answers.zoneLabel = "Otra";
      state.step = "out_of_zone";
      return {
        state,
        replies: [textMsg(withPrivacy(GREETING_LEAD)), textMsg(outOfZoneText(display))],
        handoff: { evento: "fuera_de_zona", inbound: text },
        duplicate: false,
      };
    }
    if (zoneHit?.zone) {
      state.answers.zoneId = zoneHit.zone.id;
      state.answers.zoneLabel = zoneHit.zone.title === "SS. de los Reyes" ? "San Sebastián de los Reyes" : zoneHit.zone.title;
      go(state, "q2");
      return {
        state,
        replies: [textMsg(withPrivacy(GREETING_LEAD)), q2Message()],
        handoff: null,
        duplicate: false,
      };
    }
    state.step = "q1";
    return {
      state,
      replies: [textMsg(withPrivacy(GREETING_LEAD)), q1Message()],
      handoff: null,
      duplicate: false,
    };
  }

  if (state.step === "q1") {
    const zoneHit = matchZone(text, picked);
    if (zoneHit?.ambiguous) {
      return {
        state,
        replies: remind(state, origin, `El ${zoneHit.code} puede ser más de un barrio. Elige uno en la lista.`),
        handoff: null,
        duplicate: false,
      };
    }
    if (!zoneHit?.zone) {
      const hint = state.tries >= 1 ? " Si no es ninguna, elige Otra." : "";
      return { state, replies: remind(state, origin, `Elige una zona de la lista o escribe el barrio.${hint}`), handoff: null, duplicate: false };
    }
    state.answers.zoneId = zoneHit.zone.id;
    state.answers.zoneLabel = zoneHit.zone.id === "ssreyes" ? "San Sebastián de los Reyes" : zoneHit.zone.title;
    if (zoneHit.zone.id === "otra") {
      go(state, "out_of_zone");
      return { state, replies: [textMsg(outOfZoneText(display))], handoff: { evento: "fuera_de_zona", inbound: text }, duplicate: false };
    }
    go(state, "q2");
    return { state, replies: [q2Message()], handoff: null, duplicate: false };
  }

  if (state.step === "q2") {
    const incident = matchIncident(text, picked);
    if (!incident) {
      return { state, replies: remind(state, origin), handoff: null, duplicate: false };
    }
    state.answers.incidentId = incident.id;
    state.answers.incidentLabel = incident.label;
    go(state, "q3_type");
    return { state, replies: ask("q3_type", origin), handoff: null, duplicate: false };
  }

  if (state.step === "q3_type") {
    const door = matchDoor(text, picked);
    if (!door) return { state, replies: remind(state, origin), handoff: null, duplicate: false };
    state.answers.doorId = door.id;
    state.answers.doorLabel = door.label;
    go(state, "q3_photo");
    return { state, replies: ask("q3_photo", origin), handoff: null, duplicate: false };
  }

  if (state.step === "q3_photo") {
    if (message.type === "image" && message.mediaId) {
      state.answers.doorMediaId = message.mediaId;
      state.answers.doorPhotoSkipped = false;
      go(state, "q4_photo");
      return { state, replies: ask("q4_photo", origin), handoff: null, duplicate: false };
    }
    if (cannotPhoto(message)) {
      state.answers.doorMediaId = null;
      state.answers.doorPhotoSkipped = true;
      go(state, "q4_photo");
      return { state, replies: [textMsg("De acuerdo, seguimos sin la foto de la puerta."), ...ask("q4_photo", origin)], handoff: null, duplicate: false };
    }
    return { state, replies: remind(state, origin, "Necesito la foto de la puerta, o el botón «No puedo»."), handoff: null, duplicate: false };
  }

  if (state.step === "q4_photo") {
    if (message.type === "image" && message.mediaId) {
      state.answers.lockMediaId = message.mediaId;
      state.answers.lockPhotoSkipped = false;
      go(state, "q5_when");
      return { state, replies: ask("q5_when", origin), handoff: null, duplicate: false };
    }
    if (cannotPhoto(message)) {
      state.answers.lockMediaId = null;
      state.answers.lockPhotoSkipped = true;
      go(state, "q5_when");
      return { state, replies: [textMsg("De acuerdo, seguimos sin la foto de la cerradura."), ...ask("q5_when", origin)], handoff: null, duplicate: false };
    }
    return { state, replies: remind(state, origin, "Necesito la foto de la cerradura, o el botón «No puedo»."), handoff: null, duplicate: false };
  }

  if (state.step === "q5_when") {
    if (picked === "cuando_ahora" || /\bahora\b/.test(normalize(text))) {
      state.answers.whenMode = "ahora";
      return { state, replies: acceptWhen(state, "Ahora mismo", now.toISOString()), handoff: null, duplicate: false };
    }
    if (picked === "cuando_luego") {
      state.answers.whenMode = "luego";
      go(state, "q5_time");
      return { state, replies: ask("q5_time", origin), handoff: null, duplicate: false };
    }
    const parsed = parseWhen(text, now);
    if (parsed.parsed) {
      state.answers.whenMode = "luego";
      return { state, replies: acceptWhen(state, parsed.whenText, parsed.whenAt), handoff: null, duplicate: false };
    }
    return { state, replies: remind(state, origin), handoff: null, duplicate: false };
  }

  if (state.step === "q5_time") {
    const parsed = parseWhen(text, now);
    if (!parsed.parsed) {
      if (state.tries >= 1 && text.length >= 2 && message.type !== "image") {
        return {
          state,
          replies: [
            textMsg("Anoto esa hora tal como la has escrito. El precio lo calculo con la hora de este mensaje; una persona lo ajusta si la visita es en otra franja."),
            ...acceptWhen(state, text, null),
          ],
          handoff: null,
          duplicate: false,
        };
      }
      return { state, replies: remind(state, origin, "Escríbela con una hora, por ejemplo 18:30 o mañana a las 9."), handoff: null, duplicate: false };
    }
    state.answers.whenMode = "luego";
    return { state, replies: acceptWhen(state, parsed.whenText, parsed.whenAt), handoff: null, duplicate: false };
  }

  if (state.step === "q5_name") {
    if (message.type === "image" || text.length < 2) {
      return { state, replies: remind(state, origin, "¿Cómo te llamas? Con el nombre basta."), handoff: null, duplicate: false };
    }
    state.answers.name = text.slice(0, 80);
    const closed = closeTriage(state, now, origin, display);
    return { state, replies: closed.replies, handoff: closed.handoff, duplicate: false };
  }

  if (TERMINAL.has(state.step)) {
    const replies = [];
    if (!state.noteSent) {
      state.noteSent = true;
      const note = state.step === "out_of_zone"
        ? "Si más tarde estás en una de las zonas, escríbeme «me he quedado fuera» y empezamos."
        : "Una persona sigue esta conversación. Si es una urgencia nueva, escribe que te has quedado fuera.";
      replies.push(textMsg(note));
    }
    return { state, replies, handoff: { evento: "seguimiento", inbound: text || message.type }, duplicate: false };
  }

  return { state, replies: ask(state.step, origin), handoff: null, duplicate: false };
}

export function pauseForHumanEcho(previous, echo, now) {
  const state = previous ? structuredClone(previous) : freshState(echo.waId, "", now);
  if (echo.id && state.seenIds?.includes(echo.id)) {
    return { state: previous || state, duplicate: true };
  }
  if (echo.id) state.seenIds = [...(state.seenIds || []), echo.id].slice(-40);
  state.paused = true;
  state.greeted = true;
  state.updatedAt = now.toISOString();
  return { state, duplicate: false };
}
