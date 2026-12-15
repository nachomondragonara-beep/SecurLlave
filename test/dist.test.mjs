import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

test("dist/: formularios a /api/forms, sin tokens sin hornear y sin documentos internos", () => {
  const build = spawnSync(process.execPath, ["scripts/publish.mjs"], { cwd: root });
  assert.equal(build.status, 0, build.stderr && build.stderr.toString());

  const files = walk(dist);
  const rel = (f) => path.relative(dist, f).split(path.sep).join("/");

  // 1. Todo <form> publicado envía por POST a /api/forms (Worker) con data-cf-form.
  let forms = 0;
  for (const file of files.filter((f) => f.endsWith(".html"))) {
    const html = readFileSync(file, "utf8");
    assert.doesNotMatch(html, /data-netlify/, `Resto de Netlify Forms en ${rel(file)}`);
    for (const [tag] of html.matchAll(/<form\b[^>]*>/g)) {
      forms += 1;
      assert.match(tag, /\baction="\/api\/forms"/, `Formulario sin action="/api/forms" en ${rel(file)}: ${tag}`);
      assert.match(tag, /\bmethod="POST"/i, `Formulario sin method POST en ${rel(file)}: ${tag}`);
      assert.match(tag, /\bdata-cf-form="true"/, `Formulario sin data-cf-form en ${rel(file)}: ${tag}`);
    }
  }
  assert.ok(forms >= 2, `Se esperaban al menos 2 formularios (custodia y contacto), hay ${forms}`);

  // 2. Ningún HTML/JS/manifest publicado conserva tokens __P_* o __WA_*,
  //    salvo site.js y precios-public.js, que usan los nombres de token como claves a propósito.
  const KEEP_TOKENS = new Set(["js/site.js", "js/precios-public.js"]);
  for (const file of files.filter((f) => /\.(html|js|mjs|json|webmanifest|xml|txt)$/.test(f))) {
    if (KEEP_TOKENS.has(rel(file))) continue;
    const text = readFileSync(file, "utf8");
    const left = text.match(/__(?:P|WA)_[A-Z0-9_]*/);
    assert.equal(left, null, `Token sin hornear en dist/${rel(file)}: ${left && left[0]}`);
  }

  // 3. No se publican documentos internos ni configuración.
  for (const file of files) {
    assert.ok(!rel(file).toLowerCase().endsWith(".md"), `Documento interno publicado: dist/${rel(file)}`);
  }
  for (const name of ["wrangler.jsonc", "package.json", "AGENTS.md", "assets/brand/INSTALACION-WEB.md", "worker/index.mjs"]) {
    assert.equal(existsSync(path.join(dist, name)), false, `No debe publicarse dist/${name}`);
  }

  // 4. .assetsignore viaja dentro de dist/ y _redirects solo tiene 301/302 (Cloudflare no admite 200).
  assert.equal(existsSync(path.join(dist, ".assetsignore")), true, "Falta dist/.assetsignore");
  const rules = readFileSync(path.join(dist, "_redirects"), "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
  for (const line of rules) {
    assert.match(line, /^\S+\s+\S+\s+30[12]$/, `Regla no admitida en _redirects: ${line}`);
  }
  for (const from of ["/cerrajeros", "/cerrajeros.html", "/alta-cerrajero", "/alta-cerrajero.html"]) {
    assert.ok(rules.some((l) => l.split(/\s+/)[0] === from && l.split(/\s+/)[1] === "/"), `Falta 301 de ${from} a /`);
  }
});

test("wrangler.jsonc apunta al Worker, a dist/ y a D1/R2 de producción", () => {
  const raw = readFileSync(path.join(root, "wrangler.jsonc"), "utf8");
  // Quita comentarios // de línea completa o final (sin tocar "https://" dentro de cadenas).
  const json = JSON.parse(raw.replace(/^\s*\/\/.*$/gm, ""));
  assert.equal(json.name, "securllave");
  assert.equal(json.main, "worker/index.mjs");
  assert.equal(existsSync(path.join(root, json.main)), true);
  assert.equal(json.compatibility_date, "2026-12-14");
  assert.deepEqual(json.compatibility_flags, ["nodejs_compat"]);
  assert.equal(json.assets.directory, "./dist");
  assert.equal(json.assets.binding, "ASSETS");
  assert.deepEqual(json.assets.run_worker_first, ["/api/*"]);
  assert.equal(json.assets.html_handling, "auto-trailing-slash");
  assert.equal(json.d1_databases[0].binding, "DB");
  assert.equal(json.d1_databases[0].database_id, "3cdb5282-74cc-40a7-bcd2-1b55a010ee36");
  assert.equal(json.r2_buckets[0].binding, "UPLOADS");
  assert.equal(json.r2_buckets[0].jurisdiction, "eu");
  assert.equal(json.vars.ENVIRONMENT, "production");
  assert.deepEqual(
    json.routes.map((r) => [r.pattern, r.custom_domain]),
    [["securllave.com", true], ["www.securllave.com", true]],
  );
  assert.equal(json.observability.enabled, true);
});

test("el esquema D1 solo crea (no borra ni altera datos)", () => {
  const sql = readFileSync(path.join(root, "migrations/0001_init.sql"), "utf8");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS form_submissions/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS whatsapp_sessions/);
  assert.doesNotMatch(sql, /\b(DROP|DELETE|TRUNCATE|ALTER)\b/i);
});
