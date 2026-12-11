import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  fileProblem,
  filesProblem,
  parseEuro,
  parseYears,
  spanishMobile,
  validEmail,
  validSpanishTaxId,
} from "../js/alta-validate.js";

const root = new URL("..", import.meta.url);

function read(name) {
  return readFileSync(new URL(name, root), "utf8");
}

test("NIF, NIE y CIF con letra de control", () => {
  assert.equal(validSpanishTaxId("12345678Z"), true);
  assert.equal(validSpanishTaxId("12345678-Z"), true);
  assert.equal(validSpanishTaxId("12345678A"), false);
  assert.equal(validSpanishTaxId("X1234567L"), true);
  assert.equal(validSpanishTaxId("X1234567A"), false);
  assert.equal(validSpanishTaxId("A12345674"), true);
  assert.equal(validSpanishTaxId("A12345675"), false);
  assert.equal(validSpanishTaxId("K0000000J"), true);
  assert.equal(validSpanishTaxId(""), false);
});

test("teléfono móvil español", () => {
  assert.equal(spanishMobile("633 654 734"), "+34633654734");
  assert.equal(spanishMobile("+34 633 654 734"), "+34633654734");
  assert.equal(spanishMobile("0034633654734"), "+34633654734");
  assert.equal(spanishMobile("712345678"), "+34712345678");
  assert.equal(spanishMobile("912345678"), null);
  assert.equal(spanishMobile("63365473"), null);
  assert.equal(spanishMobile(""), null);
});

test("email, años e importes", () => {
  assert.equal(validEmail("a@b.co"), true);
  assert.equal(validEmail("no-es-email"), false);
  assert.equal(parseYears("0"), 0);
  assert.equal(parseYears("70"), 70);
  assert.equal(parseYears("71"), null);
  assert.equal(parseYears(""), null);
  assert.equal(parseEuro("80"), 80);
  assert.equal(parseEuro("80,5"), 80.5);
  assert.equal(parseEuro("80.50"), 80.5);
  assert.equal(parseEuro("-1"), null);
  assert.equal(parseEuro("10.999"), null);
});

test("tamaño de archivos, por debajo del tope de 8 MB de Netlify", () => {
  assert.equal(fileProblem({ name: "poliza.pdf", size: 1000, type: "application/pdf" }), "");
  assert.match(fileProblem({ name: "grande.pdf", size: 3 * 1024 * 1024 }), /2 MB/);
  assert.match(fileProblem({ name: "foto.gif", size: 1000 }), /PDF/);
  assert.equal(fileProblem({ name: "", size: 0 }), "");
  const big = { name: "a.pdf", size: 2 * 1024 * 1024 };
  const problems = filesProblem([big, big, big, big]);
  assert.ok(problems.some((line) => /6 MB/.test(line)));
});

test("la página de alta no está en el menú principal ni en el sitemap", () => {
  const page = read("alta-cerrajero.html");
  const cerrajeros = read("cerrajeros.html");
  const index = read("index.html");
  const sitemap = read("sitemap.xml");
  const redirects = read("_redirects");
  const privacy = read("privacidad.html");

  assert.match(page, /name="alta-cerrajero"/);
  assert.match(page, /netlify-honeypot="bot-field"/);
  assert.match(page, /noindex, nofollow/);
  assert.match(page, /enctype="multipart\/form-data"/);
  assert.match(page, /Hola, me acabo de dar de alta como cerrajero/);
  assert.match(page, /Fuencarral-El Pardo/);
  assert.match(page, /Pozuelo/);
  assert.match(page, /data-service="coche"/);
  assert.doesNotMatch(page, /__P_/);
  assert.equal((page.match(/data-step="/g) || []).length, 7);

  assert.match(cerrajeros, /href="alta-cerrajero\.html">Darme de alta/);
  assert.doesNotMatch(cerrajeros, /name="cerrajero"/);
  assert.doesNotMatch(index, /alta-cerrajero/);
  assert.doesNotMatch(sitemap, /alta-cerrajero/);
  assert.match(redirects, /\/alta-cerrajero\s+\/alta-cerrajero\.html\s+200/);
  assert.match(privacy, /alta y gestión de cerrajeros colaboradores/);
});

test("publicar no rompe site.js al sustituir el número de WhatsApp", () => {
  const result = spawnSync(process.execPath, ["scripts/publish.mjs"], {
    cwd: new URL("..", import.meta.url),
  });
  assert.equal(result.status, 0, result.stderr && result.stderr.toString());
  const check = spawnSync(process.execPath, ["--check", "dist/js/site.js"], {
    cwd: new URL("..", import.meta.url),
  });
  assert.equal(check.status, 0, check.stderr && check.stderr.toString());
  const published = readFileSync(new URL("../dist/js/site.js", import.meta.url), "utf8");
  assert.match(published, /__WA_DIGITS__/);
});
