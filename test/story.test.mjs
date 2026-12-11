import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { applyPricePlaceholders } from "../lib/precios.mjs";

const root = new URL("..", import.meta.url);
const read = (name) => readFileSync(new URL(name, root), "utf8");

test("la portada explica con escenas y no inventa sellos ni precios", () => {
  const index = read("index.html");
  const story = read("js/story.js");
  const cerrajeros = read("cerrajeros.html");
  assert.match(index, /id="fuera"/);
  assert.match(index, /id="custodia"/);
  assert.match(index, /data-explorer/);
  assert.match(index, /data-file="media\/hero-loop\.mp4"/);
  assert.match(index, /inicio-hero/);
  assert.match(index, /inicio-custodia/);
  assert.match(index, /img\/whatsapp\/puertas\.png/);
  assert.match(index, /¿Dónde estás\?/);
  assert.match(index, /name="contacto"/);
  assert.match(index, /name="custodia"/);
  assert.match(index, /29 €/);
  assert.match(index, /59 €/);
  assert.match(index, /24,90 €/);
  assert.equal(/certificado|homologado/i.test(index), false);
  assert.equal(/certificado|homologado/i.test(cerrajeros), false);
  assert.match(story, /SECURLLAVE_PRECIOS/);
  assert.match(story, /priceKey\("GOLPE_DIA"\)/);
  assert.equal(story.includes("105"), false);
  assert.match(read("scripts/publish.mjs"), /story\.js/);
  const baked = applyPricePlaceholders(story);
  assert.match(baked, /priceKey\("GOLPE_DIA"\)/);
  assert.equal(baked.includes('"105"'), false);
  assert.match(read("docs/MEDIA_SLOTS.md"), /media\/hero-loop\.mp4/);
});
