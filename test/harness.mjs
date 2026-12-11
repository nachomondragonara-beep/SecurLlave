import { createHmac } from "node:crypto";
import { handleRequest } from "../lib/whatsapp/handler.mjs";

export const SECRET = "test-app-secret";
export const FROM = "34600111222";

export function memoryStore() {
  const data = new Map();
  return {
    async get(key) {
      return data.has(key) ? structuredClone(data.get(key)) : null;
    },
    async setJSON(key, value) {
      data.set(key, structuredClone(value));
    },
    snapshot(key) {
      return data.has(key) ? structuredClone(data.get(key)) : null;
    },
  };
}

export function sign(body, secret = SECRET) {
  return `sha256=${createHmac("sha256", secret).update(body).digest("hex")}`;
}

export function envelope(messages, { echoes } = {}) {
  return {
    object: "whatsapp_business_account",
    entry: [
      {
        id: "waba-test",
        changes: [
          {
            field: echoes ? "smb_message_echoes" : "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: { display_phone_number: "34633654734", phone_number_id: "pnid-test" },
              contacts: [{ profile: { name: "Ana" }, wa_id: FROM }],
              ...(echoes ? { message_echoes: echoes } : { messages }),
            },
          },
        ],
      },
    ],
  };
}

export function textMessage(id, body, from = FROM) {
  return { from, id, timestamp: "1700000000", type: "text", text: { body } };
}

export function buttonMessage(id, buttonId, title, from = FROM) {
  return {
    from,
    id,
    timestamp: "1700000000",
    type: "interactive",
    interactive: { type: "button_reply", button_reply: { id: buttonId, title } },
  };
}

export function listMessage(id, rowId, title, from = FROM) {
  return {
    from,
    id,
    timestamp: "1700000000",
    type: "interactive",
    interactive: { type: "list_reply", list_reply: { id: rowId, title, description: "" } },
  };
}

export function imageMessage(id, mediaId, from = FROM) {
  return {
    from,
    id,
    timestamp: "1700000000",
    type: "image",
    image: { id: mediaId, mime_type: "image/jpeg", sha256: "abc", caption: "" },
  };
}

export function fakeFetch() {
  const calls = [];
  const impl = async (url, options = {}) => {
    const body = options.body || "";
    calls.push({ url: String(url), body, json: body ? JSON.parse(body) : null });
    return new Response(JSON.stringify({ messages: [{ id: "out" }] }), { status: 200 });
  };
  impl.calls = calls;
  impl.graph = () => calls.filter((call) => call.url.includes("graph.facebook.com"));
  impl.sheets = () => calls.filter((call) => call.url.includes("script.google.com"));
  return impl;
}

export function testEnv(extra = {}) {
  const values = {
    WHATSAPP_TOKEN: "token-test",
    WHATSAPP_PHONE_NUMBER_ID: "pnid-test",
    WHATSAPP_VERIFY_TOKEN: "verify-test",
    WHATSAPP_APP_SECRET: SECRET,
    OPERATOR_WA_NUMBER: "34600999888",
    CONTEXT: "production",
    ...extra,
  };
  return (name) => values[name] || "";
}

export function session(extraEnv = {}) {
  const store = memoryStore();
  const fetchImpl = fakeFetch();
  const env = testEnv(extraEnv);
  return {
    store,
    fetchImpl,
    async post(payload, { secret = SECRET, now = "2026-12-15T09:00:00.000Z" } = {}) {
      const raw = JSON.stringify(payload);
      const req = new Request("https://preview.securllave.com/api/whatsapp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": sign(raw, secret),
        },
        body: raw,
      });
      const res = await handleRequest(req, { env, store, fetch: fetchImpl, now: new Date(now), origin: "https://preview.securllave.com" });
      const json = await res.json();
      return { status: res.status, json };
    },
    async get(query) {
      const req = new Request(`https://securllave.com/api/whatsapp?${query}`);
      const res = await handleRequest(req, { env, store, fetch: fetchImpl });
      return { status: res.status, text: await res.text() };
    },
  };
}

export function bodies(fetchImpl) {
  return fetchImpl.graph().map((call) => call.json);
}

export function textBodies(fetchImpl) {
  return bodies(fetchImpl)
    .filter((item) => item.type === "text")
    .map((item) => item.text.body);
}
