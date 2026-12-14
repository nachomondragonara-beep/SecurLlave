import { createHmac, timingSafeEqual } from "node:crypto";

export function verifySignature(rawBody, header, secret) {
  if (typeof rawBody !== "string" || !header || !secret) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")}`;
  const a = Buffer.from(expected);
  const b = Buffer.from(String(header));
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function readConfig(envGet) {
  const get = (name) => {
    const value = envGet(name);
    return typeof value === "string" ? value.trim() : "";
  };
  const token = get("WHATSAPP_TOKEN");
  const phoneNumberId = get("WHATSAPP_PHONE_NUMBER_ID");
  const verifyToken = get("WHATSAPP_VERIFY_TOKEN");
  const appSecret = get("WHATSAPP_APP_SECRET");
  const operator = get("OPERATOR_WA_NUMBER").replace(/\D/g, "");
  const publicNumber = get("WHATSAPP_PUBLIC_NUMBER").replace(/\D/g, "");
  const graphVersion = get("WHATSAPP_GRAPH_VERSION") || "v22.0";
  const sheetsWebhook = get("APPS_SCRIPT_WEBHOOK");
  const context = (get("ENVIRONMENT") || get("CONTEXT") || "production").toLowerCase();
  const storeName = context === "production"
    ? "whatsapp-triage"
    : `wa-${context.replace(/[^a-z0-9-]/g, "").slice(0, 40) || "dev"}`;
  return {
    token,
    phoneNumberId,
    verifyToken,
    appSecret,
    operator,
    publicNumber,
    graphVersion,
    sheetsWebhook,
    storeName,
    readyToVerify: Boolean(verifyToken),
    readyToReceive: Boolean(appSecret),
    readyToSend: Boolean(token && phoneNumberId),
  };
}

export function notConfigured() {
  return Response.json({ ok: false, error: "whatsapp_not_configured" }, { status: 503 });
}

function parseInbound(m, profileName) {
  const message = {
    kind: "message",
    id: m.id || "",
    from: m.from || "",
    profileName: profileName || "",
    type: m.type || "other",
    text: "",
    interactiveId: null,
    interactiveTitle: null,
    mediaId: null,
  };
  if (m.type === "text") message.text = m.text?.body || "";
  if (m.type === "image") {
    message.mediaId = m.image?.id || null;
    message.text = m.image?.caption || "";
  }
  if (m.type === "interactive") {
    const reply = m.interactive?.button_reply || m.interactive?.list_reply || {};
    message.interactiveId = reply.id || null;
    message.interactiveTitle = reply.title || null;
    message.text = reply.title || "";
  }
  if (m.type === "button") {
    message.interactiveId = m.button?.payload || null;
    message.interactiveTitle = m.button?.text || null;
    message.text = m.button?.text || "";
  }
  return message;
}

/** Saca mensajes del cliente y ecos de la app de WhatsApp Business. Ignora estados de entrega. */
export function extractEvents(payload) {
  const events = [];
  for (const entry of payload?.entry || []) {
    for (const change of entry?.changes || []) {
      const value = change?.value || {};
      const names = new Map();
      for (const contact of value.contacts || []) {
        if (contact.wa_id) names.set(contact.wa_id, contact.profile?.name || "");
      }
      for (const item of value.messages || []) {
        if (!item.from) continue;
        events.push(parseInbound(item, names.get(item.from) || ""));
      }
      for (const echo of value.message_echoes || []) {
        const waId = echo.to || "";
        if (!waId) continue;
        events.push({ kind: "echo", waId, id: echo.id || "" });
      }
    }
  }
  return events;
}

export const DEFAULT_SHEETS_WEBHOOK =
  "https://script.google.com/macros/s/AKfycbzwTfyIuDz29_s1_yEUzLrjKBQGL_aBVET4pMndQ0s8SYlP_shxvBwvL-GYnwwDNlHUqA/exec";

export function sheetsPayload(state, handoff, now) {
  const a = state.answers || {};
  const quote = state.quote;
  const phone = state.waId ? `+${String(state.waId).replace(/^\+/, "")}` : "";
  const price = quote?.amount != null ? `${quote.amount} €` : "";
  const lines = [
    `Evento: ${handoff.evento}`,
    `wa_id: ${state.waId}`,
    `Nombre: ${a.name || state.profileName || ""}`,
    `Teléfono: ${phone}`,
    `Zona: ${a.zoneLabel || ""}`,
    `Incidencia: ${a.incidentLabel || ""}`,
    `Puerta: ${a.doorLabel || ""}`,
    `Foto puerta (media id): ${a.doorMediaId || (a.doorPhotoSkipped ? "no puedo" : "")}`,
    `Foto cerradura (media id): ${a.lockMediaId || (a.lockPhotoSkipped ? "no puedo" : "")}`,
    `Cuándo: ${a.whenText || ""}`,
    `Precio: ${price || (quote?.needsHuman ? "lo confirma una persona" : "")}`,
    `Franja: ${quote?.kind || ""}`,
    `Pausa: ${state.paused ? "sí" : "no"}`,
    `Hora: ${now.toISOString()}`,
  ];
  if (handoff.inbound) lines.push(`Último mensaje: ${handoff.inbound}`);
  const notas = lines.join("\n");
  let segmento = "Urgencia WhatsApp";
  if (handoff.evento === "custodia") segmento = "Custodia WhatsApp";
  else if (handoff.evento === "cerrajero") segmento = "Cerrajero WhatsApp";
  else if (handoff.evento === "fuera_de_zona") segmento = "Fuera de zona";
  else if (handoff.evento === "pausa" || state.paused) segmento = "WhatsApp en pausa";
  return {
    tipo: "lead",
    nombre: a.name || state.profileName || "WhatsApp",
    empresa: "WhatsApp",
    email: "",
    telefono: phone,
    segmento,
    canal: "WhatsApp bot",
    responsable: "info@securllave.com",
    mensaje: notas,
    notas,
    origen: "whatsapp",
    evento: handoff.evento,
    wa_id: state.waId,
    precio: price,
    precio_iva_incluido: quote ? Boolean(quote.vatIncluded ?? true) : false,
    media_puerta: a.doorMediaId || "",
    media_cerradura: a.lockMediaId || "",
    timestamp: now.toISOString(),
  };
}

export function operatorText(payload) {
  return [
    "Aviso de SecurLlave por WhatsApp.",
    payload.notas,
    "El bot está en pausa si el cliente ha escrito «persona» o «humano». Este número no está en la app de WhatsApp: la respuesta al cliente sale por aquí o por la hoja.",
  ].join("\n");
}
