import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { advance } from "../lib/whatsapp/flow.mjs";
import { handleRequest } from "../lib/whatsapp/handler.mjs";
import {
  interactiveLimitErrors,
  q1Message,
  q2Message,
  q3Message,
  q3PhotoMessage,
  q4PhotoMessage,
  q5WhenMessage,
} from "../lib/whatsapp/messages.mjs";
import { easterSunday, madridParts, parseWhen, priceBand, quoteCase } from "../lib/whatsapp/time.mjs";
import { verifySignature } from "../lib/whatsapp/webhook.mjs";
import {
  FROM,
  SECRET,
  buttonMessage,
  envelope,
  imageMessage,
  listMessage,
  session,
  sign,
  textBodies,
  textMessage,
} from "./harness.mjs";

const root = new URL("..", import.meta.url);

test("firma del webhook y verificación GET", async () => {
  assert.equal(verifySignature("{}", sign("{}"), SECRET), true);
  assert.equal(verifySignature("{}", sign("{}"), "otro"), false);
  assert.equal(verifySignature("{}", "sha256=abcd", SECRET), false);
  assert.equal(verifySignature("{}", "", SECRET), false);

  const off = await handleRequest(new Request("https://securllave.com/api/whatsapp"), { env: () => "" });
  assert.equal(off.status, 503);
  assert.equal((await off.json()).error, "whatsapp_not_configured");

  const s = session();
  const ok = await s.get("hub.mode=subscribe&hub.verify_token=verify-test&hub.challenge=12345");
  assert.equal(ok.status, 200);
  assert.equal(ok.text, "12345");
  const bad = await s.get("hub.mode=subscribe&hub.verify_token=no&hub.challenge=12345");
  assert.equal(bad.status, 403);

  const raw = "{}";
  const unsigned = new Request("https://securllave.com/api/whatsapp", { method: "POST", body: raw });
  const denied = await handleRequest(unsigned, { env: s ? (name) => ({
    WHATSAPP_TOKEN: "token-test",
    WHATSAPP_PHONE_NUMBER_ID: "pnid-test",
    WHATSAPP_VERIFY_TOKEN: "verify-test",
    WHATSAPP_APP_SECRET: SECRET,
  }[name] || "") : () => "", store: s.store, fetch: s.fetchImpl });
  assert.equal(denied.status, 403);

  const missing = await handleRequest(new Request("https://securllave.com/api/whatsapp", {
    method: "POST",
    body: raw,
  }), { env: () => "" });
  assert.equal(missing.status, 503);
});

test("los botones y la lista caben en los límites de Meta", () => {
  for (const message of [q1Message(), q2Message(), q3Message(), q3PhotoMessage(), q4PhotoMessage(), q5WhenMessage()]) {
    assert.deepEqual(interactiveLimitErrors(message), []);
  }
});

test("tarifa de Madrid: día, noche, fin de semana, festivo y verano", () => {
  assert.deepEqual(easterSunday(2026), { year: 2026, month: 4, day: 5 });

  const day = new Date("2026-12-15T09:00:00.000Z");
  assert.equal(madridParts(day).hour, 10);
  assert.equal(madridParts(day).weekday, "Tue");
  assert.equal(quoteCase({ incidentId: "portazo", doorId: "normal", at: day, zoneId: "hortaleza" }).amount, 105);

  const night = new Date("2026-12-15T21:30:00.000Z");
  assert.equal(madridParts(night).hour, 22);
  assert.equal(quoteCase({ incidentId: "portazo", doorId: "normal", at: night, zoneId: "hortaleza" }).amount, 165);
  assert.equal(quoteCase({ incidentId: "llave", doorId: "normal", at: night, zoneId: "hortaleza" }).amount, 225);

  const early = new Date("2026-12-15T06:30:00.000Z");
  assert.equal(madridParts(early).hour, 7);
  assert.equal(priceBand(early, "hortaleza").kind, "other");

  const stillDay = new Date("2026-12-15T18:00:00.000Z");
  const nightStart = new Date("2026-12-15T19:00:00.000Z");
  assert.equal(madridParts(stillDay).hour, 19);
  assert.equal(quoteCase({ incidentId: "portazo", doorId: "normal", at: stillDay, zoneId: "hortaleza" }).amount, 105);
  assert.equal(madridParts(nightStart).hour, 20);
  assert.equal(quoteCase({ incidentId: "portazo", doorId: "normal", at: nightStart, zoneId: "hortaleza" }).amount, 165);

  const saturday = new Date("2026-12-12T10:00:00.000Z");
  assert.equal(quoteCase({ incidentId: "portazo", doorId: "normal", at: saturday, zoneId: "hortaleza" }).amount, 165);
  assert.equal(quoteCase({ incidentId: "llave", doorId: "normal", at: saturday, zoneId: "hortaleza" }).amount, 225);

  const newYear = new Date("2026-01-01T10:00:00.000Z");
  assert.equal(priceBand(newYear, "hortaleza").holiday, true);
  assert.equal(quoteCase({ incidentId: "portazo", doorId: "normal", at: newYear, zoneId: "hortaleza" }).amount, 165);

  const maundy = new Date("2026-04-02T08:00:00.000Z");
  assert.equal(priceBand(maundy, "alcobendas").holiday, true);
  const goodFriday = new Date("2026-04-03T08:00:00.000Z");
  assert.equal(priceBand(goodFriday, "ssreyes").holiday, true);

  const sanIsidro = new Date("2026-05-15T08:00:00.000Z");
  assert.equal(priceBand(sanIsidro, "sanchinarro").holiday, true);
  assert.equal(priceBand(sanIsidro, "alcobendas").holiday, false);
  assert.equal(quoteCase({ incidentId: "portazo", doorId: "normal", at: sanIsidro, zoneId: "alcobendas" }).amount, 105);

  const almudena = new Date("2026-11-09T10:00:00.000Z");
  assert.equal(priceBand(almudena, "pilar").holiday, true);
  assert.equal(priceBand(almudena, "moraleja").holiday, false);

  const moved = new Date("2026-11-02T09:00:00.000Z");
  assert.equal(priceBand(moved, "hortaleza").holiday, true);

  const summerDay = new Date("2026-07-15T06:00:00.000Z");
  const summerNight = new Date("2026-07-15T05:30:00.000Z");
  assert.equal(madridParts(summerDay).hour, 8);
  assert.equal(priceBand(summerDay, "hortaleza").kind, "day");
  assert.equal(madridParts(summerNight).hour, 7);
  assert.equal(priceBand(summerNight, "hortaleza").kind, "other");

  const armoured = quoteCase({ incidentId: "portazo", doorId: "acorazada", at: day, zoneId: "hortaleza" });
  assert.equal(armoured.amount, 249);
  assert.equal(quoteCase({ incidentId: "llave", doorId: "blindada", at: night, zoneId: "hortaleza" }).amount, 325);
  assert.equal(quoteCase({ incidentId: "portazo", doorId: "nose", at: day, zoneId: "hortaleza" }).needsHuman, true);
  assert.equal(quoteCase({ incidentId: "rota", doorId: "normal", at: day, zoneId: "hortaleza" }).needsHuman, true);
  assert.equal(quoteCase({ incidentId: "rota", doorId: "normal", at: day, zoneId: "hortaleza" }).amount, null);

  const later = parseWhen("mañana a las 9", day);
  assert.equal(later.parsed, true);
  assert.equal(madridParts(new Date(later.whenAt)).hour, 9);
  assert.equal(madridParts(new Date(later.whenAt)).day, 16);
});

test("simulación del webhook con fotos, precio y pausa", async () => {
  const s = session();
  const now = "2026-12-15T09:00:00.000Z";
  const steps = [
    envelope([textMessage("m1", "Hola, me he quedado fuera de casa. (origen: inicio-hero)")]),
    envelope([listMessage("m2", "zona_hortaleza", "Hortaleza")]),
    envelope([buttonMessage("m3", "inc_portazo", "Cerrada de golpe")]),
    envelope([listMessage("m4", "puerta_normal", "Normal")]),
    envelope([imageMessage("m5", "media-puerta-1")]),
    envelope([imageMessage("m6", "media-cerradura-9")]),
    envelope([buttonMessage("m7", "cuando_ahora", "Ahora mismo")]),
    envelope([textMessage("m8", "Ana")]),
  ];
  for (const payload of steps) {
    const res = await s.post(payload, { now });
    assert.equal(res.status, 200, JSON.stringify(res.json));
  }

  const graph = s.fetchImpl.graph();
  const images = graph.filter((call) => call.json.type === "image").map((call) => call.json.image.link);
  assert.ok(images.some((link) => link.endsWith("/img/whatsapp/puertas.png")));
  assert.ok(images.some((link) => link.endsWith("/img/whatsapp/cerraduras.png")));
  assert.ok(images.every((link) => link.startsWith("https://preview.securllave.com/")));

  const summary = textBodies(s.fetchImpl).find((body) => body.includes("Resumen para Ana"));
  assert.ok(summary.includes("105 €, IVA incluido"));
  assert.ok(summary.includes("El precio solo cambia si la puerta no coincide con las fotos"));
  assert.ok(summary.includes("45 €, IVA incluido"));
  assert.ok(summary.includes("https://securllave.com/terminos"));
  assert.ok(summary.includes("https://securllave.com/privacidad"));
  assert.ok(summary.includes("lugar seguro"));

  const first = textBodies(s.fetchImpl)[0];
  assert.match(first, /Información básica sobre protección de datos/);
  assert.match(first, /Ignacio Mondragón Ara/);
  assert.match(first, /securllave.com\/privacidad/);

  const sheet = s.fetchImpl.sheets().at(-1).json;
  assert.equal(sheet.tipo, "lead");
  assert.equal(sheet.nombre, "Ana");
  assert.equal(sheet.telefono, `+${FROM}`);
  assert.equal(sheet.precio, "105 €");
  assert.equal(sheet.media_puerta, "media-puerta-1");
  assert.equal(sheet.media_cerradura, "media-cerradura-9");
  assert.equal(sheet.wa_id, FROM);
  assert.equal(sheet.canal, "WhatsApp bot");

  const operator = graph.filter((call) => call.json.to === "34600999888");
  assert.ok(operator.length >= 1);
  assert.match(operator.at(-1).json.text.body, /media-puerta-1/);

  const again = await s.post(steps[7], { now });
  assert.equal(again.status, 200);
  assert.equal(s.fetchImpl.graph().length, graph.length);

  const state = s.store.snapshot(`chat:${FROM}`);
  assert.equal(state.step, "done");
  assert.equal(state.answers.doorMediaId, "media-puerta-1");
  assert.equal(state.answers.lockMediaId, "media-cerradura-9");
});

test("fuera de zona, sin precio, y no puedo en la cerradura", async () => {
  const outside = session();
  await outside.post(envelope([textMessage("z1", "Hola, me he quedado fuera.")]));
  const res = await outside.post(envelope([listMessage("z2", "zona_otra", "Otra")]));
  assert.equal(res.status, 200);
  const said = textBodies(outside.fetchImpl).join("\n");
  assert.match(said, /solo salimos en Madrid Norte/);
  assert.equal(said.includes("89 €"), false);
  assert.equal(outside.fetchImpl.sheets().at(-1).json.segmento, "Fuera de zona");

  const skip = session();
  const now = "2026-12-15T09:00:00.000Z";
  const path = [
    envelope([textMessage("a1", "Hola, me he quedado fuera de casa.")]),
    envelope([listMessage("a2", "zona_alcobendas", "Alcobendas")]),
    envelope([buttonMessage("a3", "inc_llave", "Llave echada")]),
    envelope([listMessage("a4", "puerta_blindada", "Blindada")]),
    envelope([imageMessage("a5", "media-puerta-2")]),
    envelope([buttonMessage("a6", "foto_no", "No puedo")]),
    envelope([buttonMessage("a7", "cuando_luego", "A una hora")]),
    envelope([textMessage("a8", "23:00")]),
    envelope([textMessage("a9", "Luis")]),
  ];
  for (const payload of path) assert.equal((await skip.post(payload, { now })).status, 200);
  const summary = textBodies(skip.fetchImpl).find((body) => body.startsWith("Resumen para Luis"));
  assert.match(summary, /325 €, IVA incluido/);
  assert.match(summary, /IVA incluido/);
  assert.match(summary, /no ha podido enviarla/);
  assert.equal(skip.store.snapshot(`chat:${FROM}`).answers.lockMediaId, null);
  assert.equal(skip.store.snapshot(`chat:${FROM}`).quote.kind, "other");
});

test("no lo sé, llave rota y cerradura girada no dan cifra", async () => {
  async function untilSummary(messages, now = "2026-12-15T09:00:00.000Z") {
    const s = session();
    for (const payload of messages) assert.equal((await s.post(payload, { now })).status, 200);
    return textBodies(s.fetchImpl).find((body) => body.startsWith("Resumen"));
  }
  const nose = await untilSummary([
    envelope([textMessage("n1", "Hola")]),
    envelope([listMessage("n2", "zona_hortaleza", "Hortaleza")]),
    envelope([buttonMessage("n3", "inc_portazo", "Cerrada de golpe")]),
    envelope([listMessage("n4", "puerta_nose", "No lo sé")]),
    envelope([imageMessage("n5", "media-d")]),
    envelope([imageMessage("n6", "media-l")]),
    envelope([buttonMessage("n7", "cuando_ahora", "Ahora mismo")]),
    envelope([textMessage("n8", "Nuria")]),
  ]);
  assert.match(nose, /confirma el precio cerrado/);
  assert.equal(nose.includes("89 €"), false);

  const rota = await untilSummary([
    envelope([textMessage("r1", "Hola, me he quedado fuera de casa.")]),
    envelope([textMessage("r2", "Hortaleza")]),
    envelope([textMessage("r3", "se me ha roto la llave")]),
    envelope([textMessage("r4", "normal")]),
    envelope([imageMessage("r5", "media-d")]),
    envelope([buttonMessage("r6", "foto_no", "No puedo")]),
    envelope([buttonMessage("r7", "cuando_ahora", "Ahora mismo")]),
    envelope([textMessage("r8", "Rosa")]),
  ]);
  assert.match(rota, /rota o perdida|confirma el precio/i);

  const turned = advance(null, { id: "t1", from: FROM, type: "text", text: "Hola", interactiveId: null, mediaId: null }, { now: new Date("2026-12-15T09:00:00.000Z") });
  const zone = advance(turned.state, { id: "t2", from: FROM, type: "text", text: "Las Tablas", interactiveId: null, mediaId: null }, { now: new Date("2026-12-15T09:00:00.000Z") });
  const incident = advance(zone.state, { id: "t3", from: FROM, type: "text", text: "la cerradura está girada", interactiveId: null, mediaId: null }, { now: new Date("2026-12-15T09:00:00.000Z") });
  assert.equal(incident.state.answers.incidentId, "rota");
  assert.equal(incident.state.answers.incidentLabel, "Cerradura girada");
});

test("persona para el bot y un eco de la app también", async () => {
  const s = session();
  const toCustomer = () => s.fetchImpl.graph().filter((call) => call.json.to === FROM);
  await s.post(envelope([textMessage("p1", "Hola, me he quedado fuera de casa.")]));
  await s.post(envelope([listMessage("p2", "zona_pilar", "Barrio del Pilar")]));
  const before = toCustomer().length;
  const paused = await s.post(envelope([textMessage("p3", "quiero hablar con una persona")]));
  assert.equal(paused.status, 200);
  const customerText = () => s.fetchImpl.graph()
    .filter((call) => call.json.type === "text" && call.json.to === FROM)
    .map((call) => call.json.text.body);
  assert.match(customerText().at(-1), /Paro las preguntas/);
  assert.equal(s.store.snapshot(`chat:${FROM}`).paused, true);
  assert.equal(toCustomer().length, before + 1);
  await s.post(envelope([textMessage("p4", "sigo en la calle")]));
  assert.equal(toCustomer().length, before + 1);
  assert.equal(s.fetchImpl.sheets().at(-1).json.evento, "mensaje_en_pausa");

  const echo = session();
  const echoToCustomer = () => echo.fetchImpl.graph().filter((call) => call.json.to === FROM);
  await echo.post(envelope([textMessage("e1", "Hola, me he quedado fuera de casa.")]));
  await echo.post(envelope([], {
    echoes: [{ from: "34747010921", to: FROM, id: "echo-1", type: "text", text: { body: "Ya te llamo" } }],
  }));
  const after = echoToCustomer().length;
  await echo.post(envelope([textMessage("e2", "Hortaleza")]));
  assert.equal(echoToCustomer().length, after);
  assert.equal(echo.store.snapshot(`chat:${FROM}`).paused, true);

  await s.post(envelope([textMessage("p5", "seguir")]));
  assert.equal(s.store.snapshot(`chat:${FROM}`).paused, false);
  assert.match(customerText().at(-1), /Retomamos/);
});

test("custodia y cerrajero no entran en las cinco preguntas", async () => {
  const custody = session();
  await custody.post(envelope([textMessage("c1", "Hola, quiero información de la custodia de llaves. (origen: inicio-custodia)")]));
  const said = textBodies(custody.fetchImpl).join("\n");
  assert.match(said, /7 € al año/);
  assert.match(said, /23 € al año/);
  assert.equal(said.includes("29 €"), false);
  assert.equal(said.includes("59 €"), false);
  assert.match(said, /privacidad/);
  assert.equal(said.includes("1/5"), false);
  assert.equal(custody.fetchImpl.sheets()[0].json.segmento, "Custodia WhatsApp");

  const locksmith = session();
  await locksmith.post(envelope([textMessage("k1", "Hola, soy cerrajero y quiero información de la red. (origen: cerrajeros-cabecera)")]));
  const locksmithText = textBodies(locksmith.fetchImpl).join("\n");
  assert.match(locksmithText, /tarifa íntegra/);
  assert.match(locksmithText, /sin comisiones/);
  assert.equal(locksmithText.includes("20 %"), false);
  assert.equal(locksmith.fetchImpl.sheets()[0].json.segmento, "Cerrajero WhatsApp");
});

test("el código 28050 no elige barrio solo", async () => {
  const s = session();
  await s.post(envelope([textMessage("cp1", "Hola")]));
  await s.post(envelope([textMessage("cp2", "Estoy en el 28050")]));
  assert.match(textBodies(s.fetchImpl).at(-1), /28050/);
  assert.equal(s.store.snapshot(`chat:${FROM}`).step, "q1");
});

test("cada enlace de WhatsApp lleva saludo y origen, y hay botón flotante", () => {
  const files = readdirSync(root).filter((name) => name.endsWith(".html"));
  assert.ok(files.includes("index.html"));
  for (const file of files) {
    const html = readFileSync(new URL(file, root), "utf8");
    const links = [...html.matchAll(/https:\/\/wa\.me\/__WA_DIGITS__\?text=([^"']+)/g)];
    assert.ok(links.length > 0, file);
    assert.match(html, /class="wa-float"/, file);
    for (const link of links) {
      const text = decodeURIComponent(link[1]);
      assert.match(text, /^Hola,/);
      assert.match(text, /\(origen: [a-z0-9-]+\)/);
    }
  }
  const index = readFileSync(new URL("index.html", root), "utf8");
  const decoded = [...index.matchAll(/https:\/\/wa\.me\/__WA_DIGITS__\?text=([^"']+)/g)].map((link) => decodeURIComponent(link[1]));
  assert.ok(decoded.some((text) => text.includes("origen: inicio-custodia")));
  assert.ok(decoded.some((text) => text.includes("custodia de llaves")));
  assert.ok(decoded.some((text) => text.includes("origen: inicio-hero")));
  assert.doesNotMatch(index, /cerraj|apertura|fresad|duplicad/i);
  assert.match(index, /Zero-Address/);
  assert.match(index, /VOID/);
  assert.match(index, /Punto Neutral/);
  const doors = readFileSync(new URL("img/whatsapp/puertas.png", root));
  const locks = readFileSync(new URL("img/whatsapp/cerraduras.png", root));
  assert.equal(doors.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.equal(locks.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
});

test("el número público sale de una sola línea y se puede sustituir", async () => {
  const { applyWhatsappPlaceholders, whatsappIdentity, WHATSAPP_PUBLIC_NUMBER } = await import("../lib/whatsapp/phone.mjs");
  const numberFile = readFileSync(new URL("js/whatsapp-number.js", root), "utf8");
  const phoneFile = readFileSync(new URL("lib/whatsapp/phone.mjs", root), "utf8");
  assert.match(phoneFile, new RegExp(`WHATSAPP_PUBLIC_NUMBER = "${WHATSAPP_PUBLIC_NUMBER}"`));
  assert.match(numberFile, new RegExp(`SECURLLAVE_WHATSAPP = "${WHATSAPP_PUBLIC_NUMBER}"`));
  const current = whatsappIdentity();
  assert.equal(current.digits, "34747010921");
  assert.equal(current.display, "747 01 09 21");
  const next = whatsappIdentity("34 611 222 333");
  assert.equal(next.digits, "34611222333");
  assert.equal(next.display, "611 22 23 33");
  const html = applyWhatsappPlaceholders(
    '<a href="https://wa.me/__WA_DIGITS__">__WA_DISPLAY__</a>',
    next,
  );
  assert.equal(html, '<a href="https://wa.me/34611222333">611 22 23 33</a>');
  const files = readdirSync(root).filter((name) => name.endsWith(".html"));
  for (const file of files) {
    const page = readFileSync(new URL(file, root), "utf8");
    assert.equal(page.includes("34747010921"), false, file);
    assert.equal(page.includes("747 01 09 21"), false, file);
    assert.match(page, /js\/whatsapp-number\.js/, file);
  }
  const baked = spawnSync(process.execPath, ["scripts/publish.mjs"], {
    cwd: fileURLToPath(root),
    env: { ...process.env, WHATSAPP_PUBLIC_NUMBER: "34600111222" },
    encoding: "utf8",
  });
  assert.equal(baked.status, 0, baked.stderr);
  const distIndex = readFileSync(new URL("../dist/index.html", import.meta.url), "utf8");
  assert.match(distIndex, /wa\.me\/34600111222/);
  assert.match(distIndex, /600 11 12 22/);
  assert.equal(distIndex.includes("__WA_"), false);
  assert.equal(distIndex.includes("__P_"), false);
  assert.match(distIndex, /7 €/);
  assert.match(distIndex, /23 €/);
  assert.match(distIndex, /A medida/);
  assert.match(distIndex, /24,90 €/);
  assert.doesNotMatch(distIndex, /cerraj/i);
  assert.equal(distIndex.includes("89 €"), false);
  assert.equal(distIndex.includes("35 €"), false);
  assert.equal(distIndex.includes("29 €"), false);
  assert.equal(distIndex.includes("59 €"), false);
  const distTerminos = readFileSync(new URL("../dist/terminos.html", import.meta.url), "utf8");
  assert.equal(distTerminos.includes("__P_"), false);
  assert.match(distTerminos, /Plan Básico, 7 € al año/);
  assert.match(distTerminos, /Plan Intermedio, 23 € al año/);
  const distNumber = readFileSync(new URL("../dist/js/whatsapp-number.js", import.meta.url), "utf8");
  assert.match(distNumber, /34600111222/);
  const preciosPublic = readFileSync(new URL("js/precios-public.js", root), "utf8");
  assert.match(preciosPublic, /"__P_PLAN_BASICO": "7"/);
  assert.match(preciosPublic, /"__P_PLAN_INTERMEDIO": "23"/);
  assert.match(preciosPublic, /"__P_PLAN_EMPRESA": "A medida"/);
  const { CUSTODY_PLANS, PLAN_BASICO_EUR, PLAN_INTERMEDIO_EUR, applyPricePlaceholders } = await import("../lib/precios.mjs");
  assert.equal(PLAN_BASICO_EUR, 7);
  assert.equal(PLAN_INTERMEDIO_EUR, 23);
  assert.equal(CUSTODY_PLANS.basico.priceEur, 7);
  assert.equal(CUSTODY_PLANS.intermedio.priceEur, 23);
  assert.equal(CUSTODY_PLANS.empresa.priceLabel, "A medida");
  assert.equal(
    applyPricePlaceholders("Básico __P_PLAN_BASICO € / Intermedio __P_PLAN_INTERMEDIO__ € / Empresa __P_PLAN_EMPRESA"),
    "Básico 7 € / Intermedio 23 € / Empresa A medida",
  );
  const docs = readFileSync(new URL("docs/WHATSAPP_SETUP.md", root), "utf8");
  assert.match(docs, /105 €/);
  assert.match(docs, /45 €/);
  assert.match(docs, /8:00–20:00/);
  assert.equal(docs.includes("89 €"), false);
  for (const file of files) {
    const page = readFileSync(new URL(file, root), "utf8");
    for (const oldPrice of ["89 €", "129 €", "139 €", "159 €", "169 €", "35 €", "29 €", "59 €"]) {
      assert.equal(page.includes(oldPrice), false, `${file} aún tiene ${oldPrice}`);
    }
  }
});

test("la hoja usa el mismo webhook que los formularios", () => {
  const site = readFileSync(new URL("js/site.js", root), "utf8");
  const found = site.match(/https:\/\/script\.google\.com\/macros\/s\/[^"]+/);
  const webhook = readFileSync(new URL("lib/whatsapp/webhook.mjs", root), "utf8");
  assert.ok(found);
  assert.ok(webhook.includes(found[0]));
});
