import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { handleFormRequest } from "../lib/forms/handler.mjs";
import { openD1SessionStore } from "../lib/storage/d1.mjs";
import worker from "../worker/index.mjs";
import { FROM, SECRET, envelope, fakeFetch, listMessage, sign, textMessage } from "./harness.mjs";

/**
 * Emulador real de Cloudflare D1 sobre `node:sqlite` (SQLite en memoria)
 * para validar exactamente las sentencias SQL y los parámetros `?1`, `?2`...
 */
function createSqliteD1() {
  const sqlite = new DatabaseSync(":memory:");
  return {
    sqlite,
    prepare(sql) {
      let bound = [];
      const stmt = {
        bind(...values) {
          bound = values;
          return stmt;
        },
        async first() {
          const row = sqlite.prepare(sql).get(...bound);
          return row ?? null;
        },
        async run() {
          sqlite.prepare(sql).run(...bound);
          return { success: true };
        },
        async all() {
          const results = sqlite.prepare(sql).all(...bound);
          return { results, success: true };
        },
        _execSync() {
          sqlite.exec(sql);
        },
      };
      return stmt;
    },
    async batch(statements) {
      for (const s of statements) s._execSync();
      return statements.map(() => ({ success: true }));
    },
  };
}

function createFakeR2() {
  const objects = new Map();
  return {
    objects,
    async put(key, body, options = {}) {
      let bytes;
      if (body && typeof body.getReader === "function") {
        bytes = new Uint8Array(await new Response(body).arrayBuffer());
      } else if (body instanceof ArrayBuffer) {
        bytes = new Uint8Array(body);
      } else if (ArrayBuffer.isView(body)) {
        bytes = new Uint8Array(body.buffer, body.byteOffset, body.byteLength);
      } else {
        bytes = new TextEncoder().encode(String(body ?? ""));
      }
      objects.set(key, {
        key,
        size: bytes.byteLength,
        bytes,
        httpMetadata: options.httpMetadata || {},
        customMetadata: options.customMetadata || {},
      });
      return { key, size: bytes.byteLength };
    },
  };
}

test("Worker: /api/health, redirección 301 de www y delegación a ASSETS", async () => {
  const db = createSqliteD1();
  const uploads = createFakeR2();
  const env = {
    DB: db,
    UPLOADS: uploads,
    ASSETS: {
      async fetch(req) {
        return new Response(`asset:${new URL(req.url).pathname}`, { status: 200 });
      },
    },
  };

  const health = await worker.fetch(new Request("https://securllave.com/api/health"), env, {});
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), {
    ok: true,
    service: "securllave",
    platform: "cloudflare-workers",
    hasDb: true,
    hasUploads: true,
  });

  const wwwRes = await worker.fetch(new Request("https://www.securllave.com/privacidad?ref=1"), env, {});
  assert.equal(wwwRes.status, 301);
  assert.equal(wwwRes.headers.get("location"), "https://securllave.com/privacidad?ref=1");

  const assetRes = await worker.fetch(new Request("https://securllave.com/terminos"), env, {});
  assert.equal(assetRes.status, 200);
  assert.equal(await assetRes.text(), "asset:/terminos");

  const unknownApi = await worker.fetch(new Request("https://securllave.com/api/nope"), env, {});
  assert.equal(unknownApi.status, 404);
});

test("Cloudflare Forms (/api/forms): guarda custodia y contacto en D1, filtra honeypot y soporta navegación sin JS", async () => {
  const db = createSqliteD1();
  const uploads = createFakeR2();
  const fetchImpl = fakeFetch();

  // 1. Envío JS estándar (urlencoded con X-Securllave-Client: js -> guarda en D1 sin duplicar envío a Sheets)
  const body = new URLSearchParams({
    "form-name": "custodia",
    "bot-field": "",
    name: "Lucía Gómez",
    phone: "612345678",
    email: "lucia@example.com",
    zona: "Sanchinarro 28050",
    plan: "Intermedio 2-5 llaves - 23 €",
    message: "Tardes a partir de las 18h",
    privacidad: "leida",
    terminos: "aceptados",
  });
  const jsReq = new Request("https://securllave.com/api/forms", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "X-Securllave-Client": "js",
    },
    body: body.toString(),
  });
  const jsRes = await handleFormRequest(jsReq, { db, uploads, fetch: fetchImpl, now: "2026-12-14T15:30:00.000Z" });
  assert.equal(jsRes.status, 200);
  const jsJson = await jsRes.json();
  assert.equal(jsJson.ok, true);
  assert.equal(jsJson.form, "custodia");
  assert.equal(fetchImpl.sheets().length, 0, "No duplica envío a Sheets cuando ya lo hizo el cliente JS");

  const saved = db.sqlite.prepare("SELECT * FROM form_submissions WHERE id = ?").get(jsJson.id);
  assert.equal(saved.form_name, "custodia");
  assert.equal(saved.canal, "Web Custodia");
  assert.equal(saved.nombre, "Lucía Gómez");
  assert.equal(saved.zona, "Sanchinarro 28050");
  assert.equal(saved.plan_nivel, "Intermedio");
  assert.equal(saved.sheets_forwarded, 0);

  // 2. Honeypot relleno: bloquea spam sin guardar fila ni llamar a Sheets
  const spamReq = new Request("https://securllave.com/api/forms", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "X-Securllave-Client": "js",
    },
    body: new URLSearchParams({
      "form-name": "contacto",
      "bot-field": "soy-un-bot",
      name: "Spammer",
    }).toString(),
  });
  const spamRes = await handleFormRequest(spamReq, { db, uploads, fetch: fetchImpl });
  assert.equal(spamRes.status, 200);
  assert.equal((await spamRes.json()).spam, true);
  const countAfterSpam = db.sqlite.prepare("SELECT COUNT(*) AS n FROM form_submissions").get().n;
  assert.equal(countAfterSpam, 1);

  // 3. Envío HTML nativo sin JS (Accept: text/html): guarda en D1, reenvía a Google Sheets y redirige 303 a /gracias
  const htmlNavReq = new Request("https://securllave.com/api/forms", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "text/html,application/xhtml+xml",
      "Sec-Fetch-Mode": "navigate",
    },
    body: new URLSearchParams({
      "form-name": "contacto",
      name: " Gestoría Norte SL ",
      phone: "699888777",
      email: "info@gestorianorte.es",
      zona: "Alcobendas",
      profile: "Plan Empresa - A medida",
      message: "Custodia de 25 juegos de llaves",
      privacidad: "aceptada",
    }).toString(),
  });
  const navRes = await handleFormRequest(htmlNavReq, { db, uploads, fetch: fetchImpl });
  assert.equal(navRes.status, 303);
  assert.equal(navRes.headers.get("location"), "https://securllave.com/gracias");
  assert.equal(fetchImpl.sheets().length, 1, "Reenvió a Google Sheets en servidor para formulario sin JS");
  assert.equal(fetchImpl.sheets()[0].json.tipo, "lead");
  assert.equal(fetchImpl.sheets()[0].json.canal, "Web Contacto");
  assert.equal(fetchImpl.sheets()[0].json.plan_nivel, "Empresa");
});

test("Cloudflare Forms (/api/forms): multipart/form-data guarda adjuntos válidos en R2 y rechaza formatos o tamaños inválidos", async () => {
  const db = createSqliteD1();
  const uploads = createFakeR2();

  const fd = new FormData();
  fd.append("form-name", "alta-cerrajero");
  fd.append("name", "TEST Carlos Ruiz");
  fd.append("nif", "12345678Z");
  fd.append("phone", "+34747010921");
  fd.append("email", "carlos@example.com");
  fd.append("situacion", "Autónomo");
  fd.append("marca", "TEST");
  fd.append("doc_alta", new File([new Uint8Array([0x25, 0x50, 0x44, 0x46])], "alta-autonomo.pdf", { type: "application/pdf" }));
  fd.append("doc_seguro", new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "poliza rc.png", { type: "image/png" }));

  const req = new Request("https://securllave.com/api/forms", {
    method: "POST",
    headers: { "X-Securllave-Client": "js" },
    body: fd,
  });
  const res = await handleFormRequest(req, { db, uploads, now: "2026-12-14T15:35:00.000Z" });
  assert.equal(res.status, 200);
  const json = await res.json();
  assert.equal(json.ok, true);
  assert.equal(json.files, 2);
  assert.equal(uploads.objects.size, 2);

  const row = db.sqlite.prepare("SELECT * FROM form_submissions WHERE id = ?").get(json.id);
  assert.equal(row.form_name, "alta-cerrajero");
  assert.equal(row.marca, "TEST");
  const filesMeta = JSON.parse(row.files_json);
  assert.equal(filesMeta.length, 2);
  assert.match(filesMeta[0].key, /^forms\/alta-cerrajero\/2026-12-14\//);

  // Rechaza extensión no permitida (.exe)
  const badFd = new FormData();
  badFd.append("form-name", "alta-cerrajero");
  badFd.append("name", "Carlos");
  badFd.append("doc_alta", new File([new Uint8Array([1, 2, 3])], "virus.exe", { type: "application/octet-stream" }));
  const badRes = await handleFormRequest(
    new Request("https://securllave.com/api/forms", { method: "POST", body: badFd }),
    { db, uploads },
  );
  assert.equal(badRes.status, 400);
  assert.equal((await badRes.json()).error, "invalid_files");
});

test("WhatsApp en Cloudflare Worker: guarda y recupera sesiones en Cloudflare D1 (whatsapp_sessions)", async () => {
  const db = createSqliteD1();
  const store = openD1SessionStore(db, "whatsapp-triage");
  assert.equal(await store.get(`chat:${FROM}`), null);

  const fetchImpl = fakeFetch();
  const env = {
    DB: db,
    WHATSAPP_TOKEN: "token-test",
    WHATSAPP_PHONE_NUMBER_ID: "pnid-test",
    WHATSAPP_VERIFY_TOKEN: "verify-test",
    WHATSAPP_APP_SECRET: SECRET,
    OPERATOR_WA_NUMBER: "34600999888",
    ENVIRONMENT: "production",
  };

  // Verificación GET del webhook de Meta a través del Worker
  const verifyRes = await worker.fetch(
    new Request("https://securllave.com/api/whatsapp?hub.mode=subscribe&hub.verify_token=verify-test&hub.challenge=98765"),
    env,
    {},
  );
  assert.equal(verifyRes.status, 200);
  assert.equal(await verifyRes.text(), "98765");

  // Flujo POST firmando con HMAC y persistiendo estado en D1
  const originalFetch = globalThis.fetch;
  globalThis.fetch = fetchImpl;
  try {
    const step1 = JSON.stringify(envelope([textMessage("d1-m1", "Hola, me he quedado fuera de casa.")]));
    const r1 = await worker.fetch(
      new Request("https://securllave.com/api/whatsapp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": sign(step1, SECRET),
        },
        body: step1,
      }),
      env,
      {},
    );
    assert.equal(r1.status, 200);

    const saved1 = await store.get(`chat:${FROM}`);
    assert.equal(saved1.step, "q1");

    const step2 = JSON.stringify(envelope([listMessage("d1-m2", "zona_hortaleza", "Hortaleza")]));
    const r2 = await worker.fetch(
      new Request("https://securllave.com/api/whatsapp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-hub-signature-256": sign(step2, SECRET),
        },
        body: step2,
      }),
      env,
      {},
    );
    assert.equal(r2.status, 200);

    const saved2 = await store.get(`chat:${FROM}`);
    assert.equal(saved2.step, "q2");
    assert.equal(saved2.answers.zoneId, "hortaleza");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
