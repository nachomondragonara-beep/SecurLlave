import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyPricePlaceholders } from "../lib/precios.mjs";
import { applyWhatsappPlaceholders, whatsappIdentity } from "../lib/whatsapp/phone.mjs";
import { spawnSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sync = spawnSync(process.execPath, ["scripts/sync-whatsapp-number.mjs"], { cwd: root, stdio: "inherit" });
if (sync.status !== 0) {
  throw new Error(`Falló sync-whatsapp-number.mjs (código ${sync.status})`);
}
const phone = whatsappIdentity(process.env.WHATSAPP_PUBLIC_NUMBER || "");
const dist = path.join(root, "dist");
const RETIRED_HTML = new Set(["cerrajeros.html", "alta-cerrajero.html"]);
const RETIRED_JS = new Set(["alta-cerrajero.js", "alta-validate.js"]);
const UNUSED_MEDIA = new Set(["assets/media/hero-entrega-punto-neutral.mp4"]);

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

const names = await readdir(root);
for (const name of names) {
  if (name.endsWith(".html") && !RETIRED_HTML.has(name)) {
    await cp(path.join(root, name), path.join(dist, name));
  }
}
// .assetsignore va dentro de dist/: Workers Static Assets lo lee desde la carpeta publicada.
for (const name of ["robots.txt", "sitemap.xml", "_redirects", ".assetsignore", "favicon.ico", "site.webmanifest"]) {
  await cp(path.join(root, name), path.join(dist, name));
}
for (const dir of ["css", "assets", "img"]) {
  await cp(path.join(root, dir), path.join(dist, dir), {
    recursive: true,
    filter(src) {
      const base = path.basename(src);
      if (base === ".DS_Store") return false;
      // Documentos internos (p. ej. assets/brand/INSTALACION-WEB.md) nunca se publican.
      if (base.toLowerCase().endsWith(".md")) return false;
      const rel = path.relative(root, src).split(path.sep).join("/");
      if (rel === "assets/brand/hoja-de-muestra" || rel.startsWith("assets/brand/hoja-de-muestra/")) {
        return false;
      }
      // Vídeo antiguo del Hero: sustituido por la animación SVG (PR #11) y sin referencias en la web.
      if (UNUSED_MEDIA.has(rel)) return false;
      return true;
    },
  });
}
await mkdir(path.join(dist, "js"), { recursive: true });
for (const name of await readdir(path.join(root, "js"))) {
  if (!RETIRED_JS.has(name)) {
    await cp(path.join(root, "js", name), path.join(dist, "js", name), { recursive: true });
  }
}

async function bake(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await bake(full);
      continue;
    }
    // Estos archivos usan los tokens como nombres. Si se sustituyen, site.js deja de ser JavaScript válido.
    if (entry.name === "precios-public.js" || entry.name === "site.js") continue;
    if (!/\.(html|js|mjs)$/.test(entry.name)) continue;
    const text = await readFile(full, "utf8");
    if (!text.includes("__WA_") && !text.includes("__P_")) continue;
    const baked = applyPricePlaceholders(applyWhatsappPlaceholders(text, phone));
    const unresolved = baked.match(/__(?:WA|P)_[A-Z0-9_]+/);
    if (unresolved) {
      throw new Error(`Token sin hornear en ${path.relative(root, full)}: ${unresolved[0]}`);
    }
    await writeFile(full, baked);
  }
}
await bake(dist);
await writeFile(
  path.join(dist, "js/whatsapp-number.js"),
  `/* Número público usado en esta publicación. */\nwindow.SECURLLAVE_WHATSAPP = "${phone.digits}";\n`,
);
