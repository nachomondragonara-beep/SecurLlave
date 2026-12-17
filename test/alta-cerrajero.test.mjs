import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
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
  assert.equal(spanishMobile("747 01 09 21"), "+34747010921");
  assert.equal(spanishMobile("+34 747 01 09 21"), "+34747010921");
  assert.equal(spanishMobile("0034747010921"), "+34747010921");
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

test("tamaño de archivos: máximo 2 MB por archivo y 6 MB en total", () => {
  assert.equal(fileProblem({ name: "poliza.pdf", size: 1000, type: "application/pdf" }), "");
  assert.match(fileProblem({ name: "grande.pdf", size: 3 * 1024 * 1024 }), /2 MB/);
  assert.match(fileProblem({ name: "foto.gif", size: 1000 }), /PDF/);
  assert.equal(fileProblem({ name: "", size: 0 }), "");
  const big = { name: "a.pdf", size: 2 * 1024 * 1024 };
  const problems = filesProblem([big, big, big, big]);
  assert.ok(problems.some((line) => /6 MB/.test(line)));
});

test("las rutas antiguas de cerrajeros están fuera de indexación pública", () => {
  const page = read("alta-cerrajero.html");
  const cerrajeros = read("cerrajeros.html");
  const index = read("index.html");
  const sitemap = read("sitemap.xml");
  const redirects = read("_redirects");
  const robots = read("robots.txt");
  const privacy = read("privacidad.html");

  assert.match(page, /name="alta-cerrajero"/);
  assert.match(page, /data-cf-form="true"/);
  assert.match(page, /name="bot-field"/);
  assert.match(page, /noindex, nofollow/);
  assert.match(page, /enctype="multipart\/form-data"/);
  assert.match(page, /Hola, me acabo de dar de alta como cerrajero/);
  assert.match(page, /Fuencarral-El Pardo/);
  assert.match(page, /Pozuelo/);
  assert.match(page, /data-service="coche"/);
  assert.doesNotMatch(page, /__P_/);
  assert.equal((page.match(/data-step="/g) || []).length, 7);

  assert.match(cerrajeros, /noindex, nofollow/);
  assert.doesNotMatch(cerrajeros, /name="cerrajero"/);
  assert.doesNotMatch(index, /alta-cerrajero/);

  assert.doesNotMatch(sitemap, /cerrajeros/);
  assert.doesNotMatch(sitemap, /alta-cerrajero/);
  for (const url of [
    "https://securllave.com/",
    "https://securllave.com/terminos",
    "https://securllave.com/privacidad",
    "https://securllave.com/aviso-legal",
    "https://securllave.com/cookies",
  ]) {
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), `Falta ${url} en sitemap.xml`);
  }

  assert.doesNotMatch(redirects, /\s200$/m, "Workers Static Assets usa html_handling en vez de rewrites 200 en _redirects");
  assert.match(redirects, /^\/cerrajeros\s+\/\s+301$/m);
  assert.match(redirects, /^\/cerrajeros\.html\s+\/\s+301$/m);
  assert.match(redirects, /^\/alta-cerrajero\s+\/\s+301$/m);
  assert.match(redirects, /^\/alta-cerrajero\.html\s+\/\s+301$/m);
  const wranglerConfig = read("wrangler.jsonc");
  assert.match(wranglerConfig, /"html_handling":\s*"auto-trailing-slash"/);

  assert.match(robots, /^Disallow:\s*\/cerrajeros$/m);
  assert.match(robots, /^Disallow:\s*\/cerrajeros\.html$/m);
  assert.match(robots, /^Disallow:\s*\/alta-cerrajero$/m);
  assert.match(robots, /^Disallow:\s*\/alta-cerrajero\.html$/m);
  assert.doesNotMatch(robots, /Disallow:\s*\/(terminos|privacidad|aviso-legal|cookies|gracias)/);

  assert.doesNotMatch(privacy, /cerraj/i);
  assert.match(privacy, /Zero-Address/);
});

test("publicar no rompe site.js, hornea dist/ y excluye páginas antiguas de cerrajeros", () => {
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
  assert.doesNotMatch(published, /cerraj/i);

  assert.equal(existsSync(new URL("../dist/cerrajeros.html", import.meta.url)), false);
  assert.equal(existsSync(new URL("../dist/alta-cerrajero.html", import.meta.url)), false);
  assert.equal(existsSync(new URL("../dist/js/alta-cerrajero.js", import.meta.url)), false);
  assert.equal(existsSync(new URL("../dist/js/alta-validate.js", import.meta.url)), false);
  assert.equal(existsSync(new URL("../dist/favicon.ico", import.meta.url)), true);
  assert.equal(existsSync(new URL("../dist/site.webmanifest", import.meta.url)), true);
  assert.equal(existsSync(new URL("../dist/assets/brand/hoja-de-muestra", import.meta.url)), false);
  for (const kept of ["index.html", "gracias.html", "terminos.html", "privacidad.html", "aviso-legal.html", "cookies.html"]) {
    assert.equal(existsSync(new URL(`../dist/${kept}`, import.meta.url)), true, `Falta dist/${kept}`);
    const html = readFileSync(new URL(`../dist/${kept}`, import.meta.url), "utf8");
    assert.doesNotMatch(html, /cerraj|apertura|bomb[ií]n|fresad|duplicad/i, `Referencia residual en dist/${kept}`);
    assert.equal(html.includes("__WA_"), false, `Token WA sin hornear en dist/${kept}`);
    assert.equal(html.includes("__P_"), false, `Token P sin hornear en dist/${kept}`);
    assert.match(html, /name="theme-color" content="#0B2545"/, `theme-color oficial en dist/${kept}`);
    assert.match(html, /logo-securllave-dia\.svg/, `logo modo día en dist/${kept}`);
    assert.match(html, /logo-securllave-noche\.svg/, `logo modo noche en dist/${kept}`);
    assert.match(html, /og-image-securllave\.png/, `og:image oficial en dist/${kept}`);
  }
});

test("sin enlaces internos ni anclas rotas en dist/", () => {
  const pages = ["index.html", "gracias.html", "terminos.html", "privacidad.html", "aviso-legal.html", "cookies.html", "donde-dejar-llave-de-repuesto.html", "me-he-dejado-las-llaves-dentro.html"];
  const cleanRoutes = new Map([
    ["/", "index.html"],
    ["/api/forms", "index.html"],
    ["/terminos", "terminos.html"],
    ["/privacidad", "privacidad.html"],
    ["/aviso-legal", "aviso-legal.html"],
    ["/cookies", "cookies.html"],
    ["/gracias", "gracias.html"],
    ["/donde-dejar-llave-de-repuesto", "donde-dejar-llave-de-repuesto.html"],
    ["/me-he-dejado-las-llaves-dentro", "me-he-dejado-las-llaves-dentro.html"],
  ]);
  const idsByPage = new Map();
  for (const page of pages) {
    const html = readFileSync(new URL(`../dist/${page}`, import.meta.url), "utf8");
    const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    idsByPage.set(page, ids);
  }

  for (const page of pages) {
    const html = readFileSync(new URL(`../dist/${page}`, import.meta.url), "utf8");
    const attrs = [...html.matchAll(/\b(?:href|src|action)="([^"]+)"/g)].map((m) => m[1]);
    for (const raw of attrs) {
      if (/^(mailto:|tel:|https?:\/\/(?!securllave\.com))/.test(raw)) continue;
      let target = raw;
      if (target.startsWith("https://securllave.com")) {
        target = target.slice("https://securllave.com".length) || "/";
      }
      const [rawPath, hash] = target.split("#");
      let targetFile = page;
      if (rawPath) {
        if (cleanRoutes.has(rawPath)) {
          targetFile = cleanRoutes.get(rawPath);
        } else {
          const cleanPath = rawPath.replace(/^\//, "");
          assert.equal(
            existsSync(new URL(`../dist/${cleanPath}`, import.meta.url)),
            true,
            `Enlace o recurso roto en dist/${page}: ${raw}`,
          );
          targetFile = cleanPath;
        }
      }
      if (hash) {
        const ids = idsByPage.get(targetFile);
        assert.ok(ids && ids.has(hash), `Ancla rota #${hash} hacia ${targetFile} desde dist/${page}`);
      }
    }
  }
});

test("site.js envía plan (Básico / Intermedio / Empresa) y barrio/CP a Sheets (tipo lead) y Cloudflare Forms (/api/forms)", async () => {
  const code = read("js/site.js");

  async function submitFakeForm(formName, fields) {
    const calls = [];
    let submitHandler = null;
    const statusNode = { className: "", textContent: "" };
    const submitBtn = { disabled: false, textContent: "Enviar" };
    const fakeForm = {
      hasAttribute(attr) { return attr === "data-cf-form"; },
      getAttribute(attr) {
        if (attr === "name") return formName;
        if (attr === "data-success") return "OK";
        return null;
      },
      querySelector(sel) {
        if (sel === '[name="bot-field"]') return { value: "" };
        if (sel === '[type="submit"]') return submitBtn;
        if (sel === ".form-status") return statusNode;
        return null;
      },
      addEventListener(type, fn) {
        if (type === "submit") submitHandler = fn;
      },
      reset() { this.wasReset = true; },
      _fields: fields,
    };

    class FakeFormData {
      constructor(f) { this._entries = Object.entries(f._fields); }
      get(key) {
        const hit = this._entries.find(([k]) => k === key);
        return hit ? hit[1] : null;
      }
      forEach(cb) {
        for (const [k, v] of this._entries) cb(v, k);
      }
    }

    const sandbox = {
      URLSearchParams,
      FormData: FakeFormData,
      Promise,
      console,
      window: {
        SECURLLAVE_WHATSAPP: "34747010921",
        SECURLLAVE_PRECIOS: {},
        matchMedia: () => ({ matches: true }),
      },
      document: {
        documentElement: { classList: { add() {} }, nodeType: 1, attributes: [], firstChild: null },
        getElementById: () => null,
        querySelectorAll(sel) {
          if (sel === "form[data-cf-form]") return [fakeForm];
          return [];
        },
        addEventListener() {},
      },
      fetch(url, opts) {
        calls.push({ url, opts });
        return Promise.resolve({ ok: true });
      },
    };

    vm.runInNewContext(code, sandbox);
    assert.ok(submitHandler, "site.js registró el submit");
    submitHandler({ preventDefault() {} });
    await new Promise((r) => setTimeout(r, 10));

    const sheetsCall = calls.find((c) => String(c.url).includes("script.google.com"));
    const cfCall = calls.find((c) => c.url === "/api/forms");
    assert.ok(sheetsCall, "envió al webhook de Sheets");
    assert.ok(cfCall, "envió a Cloudflare Forms (/api/forms)");
    return {
      sheets: JSON.parse(sheetsCall.opts.body),
      cf: new URLSearchParams(cfCall.opts.body),
      statusNode,
    };
  }

  for (const [label, planVal] of [
    ["Básico", "Básico 1 llave - 7 €"],
    ["Intermedio", "Intermedio 2-5 llaves - 23 €"],
    ["Empresa", "Empresa - A medida"],
  ]) {
    const res = await submitFakeForm("custodia", {
      "form-name": "custodia",
      name: "Marta",
      phone: "600123456",
      email: "marta@example.com",
      zona: "Sanchinarro 28050",
      plan: planVal,
      message: "Por la tarde",
      privacidad: "leida",
      terminos: "aceptados",
    });
    assert.equal(res.sheets.tipo, "lead");
    assert.equal(res.sheets.canal, "Web Custodia");
    assert.equal(res.sheets.plan, planVal);
    assert.equal(res.sheets.plan_nivel, label);
    assert.equal(res.sheets.zona, "Sanchinarro 28050");
    assert.equal(res.sheets.barrio_cp, "Sanchinarro 28050");
    assert.match(res.sheets.segmento, new RegExp(`Custodia · ${label}`));
    assert.match(res.sheets.notas, new RegExp(`plan: ${planVal}`));
    assert.match(res.sheets.notas, /barrio_cp: Sanchinarro 28050/);
    assert.equal(res.cf.get("form-name"), "custodia");
    assert.equal(res.cf.get("plan"), planVal);
    assert.equal(res.cf.get("zona"), "Sanchinarro 28050");
  }

  const b2b = await submitFakeForm("contacto", {
    "form-name": "contacto",
    plan: "",
    name: "Flotas Madrid SL",
    phone: "611222333",
    email: "flotas@example.com",
    zona: "28108 Alcobendas",
    profile: "Plan Empresa - A medida",
    message: "40 vehículos en renting",
    privacidad: "aceptada",
  });
  assert.equal(b2b.sheets.tipo, "lead");
  assert.equal(b2b.sheets.canal, "Web Contacto");
  assert.equal(b2b.sheets.plan, "Plan Empresa - A medida");
  assert.equal(b2b.sheets.plan_nivel, "Empresa");
  assert.equal(b2b.sheets.zona, "28108 Alcobendas");
  assert.match(b2b.sheets.notas, /plan: Plan Empresa - A medida/);
  assert.match(b2b.sheets.notas, /barrio_cp: 28108 Alcobendas/);
  assert.equal(b2b.cf.get("form-name"), "contacto");
  assert.equal(b2b.cf.get("plan"), "Plan Empresa - A medida");
  assert.equal(b2b.cf.get("profile"), "Plan Empresa - A medida");
  assert.equal(b2b.cf.get("zona"), "28108 Alcobendas");
});
