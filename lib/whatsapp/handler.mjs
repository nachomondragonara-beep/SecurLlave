import { openD1SessionStore } from "../storage/d1.mjs";
import { advance, pauseForHumanEcho } from "./flow.mjs";
import { whatsappIdentity } from "./phone.mjs";
import {
  DEFAULT_SHEETS_WEBHOOK,
  extractEvents,
  notConfigured,
  operatorText,
  readConfig,
  sheetsPayload,
  verifySignature,
} from "./webhook.mjs";

const STORE_NAME = "whatsapp-triage";

function chatKey(waId) {
  return `chat:${waId}`;
}

async function graphSend(cfg, to, message, fetchImpl) {
  const url = `https://graph.facebook.com/${cfg.graphVersion}/${cfg.phoneNumberId}/messages`;
  const res = await fetchImpl(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      ...message,
    }),
  });
  const body = await res.text();
  if (!res.ok) {
    const error = new Error(`WhatsApp Graph ${res.status}`);
    error.status = res.status;
    error.body = body.slice(0, 500);
    throw error;
  }
  return body;
}

async function postSheets(url, payload, fetchImpl) {
  const res = await fetchImpl(url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Sheets ${res.status} ${body.slice(0, 180)}`);
  }
}

async function deliver(cfg, state, replies, handoff, now, fetchImpl) {
  const sent = [];
  for (const message of replies) {
    await graphSend(cfg, state.waId, message, fetchImpl);
    sent.push(message);
  }
  if (!handoff) return sent;
  const payload = sheetsPayload(state, handoff, now);
  const sheetsUrl = cfg.sheetsWebhook || DEFAULT_SHEETS_WEBHOOK;
  try {
    await postSheets(sheetsUrl, payload, fetchImpl);
    state.handedOff = true;
  } catch (error) {
    console.error(JSON.stringify({
      message: "whatsapp_sheets_notify_failed",
      error: error instanceof Error ? error.message : String(error),
    }));
  }
  if (cfg.operator && cfg.operator !== String(state.waId).replace(/\D/g, "")) {
    try {
      await graphSend(cfg, cfg.operator, { type: "text", text: { body: operatorText(payload) } }, fetchImpl);
    } catch (error) {
      console.error(JSON.stringify({
        message: "whatsapp_operator_notify_failed",
        status: error.status || null,
        detail: String(error.body || error.message || "").slice(0, 180),
      }));
    }
  }
  return sent;
}

export async function handleRequest(req, deps = {}) {
  const envGet = deps.env || ((name) => (typeof process !== "undefined" && process.env ? process.env[name] || "" : ""));
  const cfg = readConfig(envGet);
  const fetchImpl = deps.fetch || fetch;
  const now = deps.now ? new Date(deps.now) : new Date();

  if (req.method === "GET") {
    if (!cfg.readyToVerify) return notConfigured();
    const url = new URL(req.url);
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    if (mode === "subscribe" && token === cfg.verifyToken && challenge) {
      return new Response(challenge, { status: 200, headers: { "content-type": "text/plain; charset=utf-8" } });
    }
    return new Response("Forbidden", { status: 403 });
  }

  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 });
  if (!cfg.readyToReceive || !cfg.readyToSend) return notConfigured();

  const raw = await req.text();
  const signature = req.headers.get("x-hub-signature-256");
  if (!verifySignature(raw, signature, cfg.appSecret)) {
    return new Response("Forbidden", { status: 403 });
  }

  let payload;
  try {
    payload = raw ? JSON.parse(raw) : {};
  } catch {
    return Response.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  const origin = deps.origin || new URL(req.url).origin;
  const store = deps.store || openD1SessionStore(deps.db, cfg.storeName || STORE_NAME);
  const phoneDisplay = whatsappIdentity(cfg.publicNumber).display;
  const events = extractEvents(payload);
  const trace = [];

  for (const event of events) {
    const waId = event.kind === "echo" ? event.waId : event.from;
    if (!waId) continue;
    const key = chatKey(waId);
    const previous = await store.get(key);
    if (event.kind === "echo") {
      const paused = pauseForHumanEcho(previous, event, now);
      if (!paused.duplicate) await store.setJSON(key, paused.state);
      trace.push({ waId, echo: true, duplicate: paused.duplicate });
      continue;
    }
    const result = advance(previous, event, { now, origin, phoneDisplay });
    if (result.duplicate) {
      trace.push({ waId, duplicate: true });
      continue;
    }
    try {
      await deliver(cfg, result.state, result.replies, result.handoff, now, fetchImpl);
    } catch (error) {
      console.error(JSON.stringify({
        message: "whatsapp_reply_failed",
        waTail: waId.slice(-4),
        status: error.status || null,
        detail: String(error.body || error.message || "").slice(0, 180),
      }));
      return Response.json({ ok: false, error: "send_failed" }, { status: 500 });
    }
    await store.setJSON(key, result.state);
    trace.push({
      waId,
      step: result.state.step,
      paused: result.state.paused,
      replies: result.replies.length,
      handoff: result.handoff?.evento || null,
    });
  }

  return Response.json({ ok: true, handled: trace.length });
}
