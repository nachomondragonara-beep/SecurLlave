import { bodies, envelope, imageMessage, listMessage, session, textMessage, buttonMessage } from "./harness.mjs";

const now = "2026-12-15T09:00:00.000Z";
const s = session();
const steps = [
  ["saludo", envelope([textMessage("m1", "Hola, me he quedado fuera de casa. (origen: simulador)")])],
  ["zona", envelope([listMessage("m2", "zona_hortaleza", "Hortaleza")])],
  ["incidencia", envelope([buttonMessage("m3", "inc_portazo", "Cerrada de golpe")])],
  ["puerta", envelope([listMessage("m4", "puerta_normal", "Normal")])],
  ["foto puerta", envelope([imageMessage("m5", "media-puerta-sim")])],
  ["foto cerradura", envelope([imageMessage("m6", "media-cerradura-sim")])],
  ["cuándo", envelope([buttonMessage("m7", "cuando_ahora", "Ahora mismo")])],
  ["nombre", envelope([textMessage("m8", "Ana")])],
];

let cursor = 0;
for (const [label, payload] of steps) {
  const res = await s.post(payload, { now });
  const fresh = bodies(s.fetchImpl).slice(cursor);
  cursor = bodies(s.fetchImpl).length;
  console.log(`\n== ${label} (${res.status}) ==`);
  for (const message of fresh.filter((item) => item.to !== "34600999888")) {
    if (message.type === "text") console.log(message.text.body);
    else if (message.type === "image") console.log(`[imagen] ${message.image.link}\n${message.image.caption}`);
    else console.log(`[${message.interactive.type}] ${message.interactive.body.text}`);
  }
}

const state = s.store.snapshot("chat:34600111222");
console.log("\n== estado ==");
console.log(JSON.stringify({ step: state.step, answers: state.answers, quote: state.quote }, null, 2));
