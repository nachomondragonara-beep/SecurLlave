import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyPricePlaceholders } from "../lib/precios.mjs";
import { applyWhatsappPlaceholders, whatsappIdentity } from "../lib/whatsapp/phone.mjs";
import { spawnSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
spawnSync(process.execPath, ["scripts/sync-whatsapp-number.mjs"], { cwd: root, stdio: "inherit" });
const phone = whatsappIdentity(process.env.WHATSAPP_PUBLIC_NUMBER || "");
const dist = path.join(root, "dist");

await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

const names = await readdir(root);
for (const name of names) {
  if (name.endsWith(".html")) await cp(path.join(root, name), path.join(dist, name));
}
for (const name of ["robots.txt", "sitemap.xml", "_redirects"]) {
  await cp(path.join(root, name), path.join(dist, name));
}
for (const dir of ["css", "js", "assets", "img"]) {
  await cp(path.join(root, dir), path.join(dist, dir), { recursive: true });
}

async function bake(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await bake(full);
      continue;
    }
    // Estos archivos usan los tokens como nombres. Si se sustituyen, site.js deja de ser JavaScript válido.
    if (entry.name === "precios-public.js" || entry.name === "site.js" || entry.name === "story.js") continue;
    if (!/\.(html|js|mjs)$/.test(entry.name)) continue;
    const text = await readFile(full, "utf8");
    if (!text.includes("__WA_") && !text.includes("__P_")) continue;
    await writeFile(full, applyPricePlaceholders(applyWhatsappPlaceholders(text, phone)));
  }
}
await bake(dist);
await writeFile(
  path.join(dist, "js/whatsapp-number.js"),
  `/* Número público usado en esta publicación. */\nwindow.SECURLLAVE_WHATSAPP = "${phone.digits}";\n`,
);
