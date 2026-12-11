import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(path.join(root, "lib/whatsapp/phone.mjs"), "utf8");
const match = source.match(/export const WHATSAPP_PUBLIC_NUMBER = "(\d+)"/);
if (!match) throw new Error("No está WHATSAPP_PUBLIC_NUMBER en lib/whatsapp/phone.mjs");
writeFileSync(
  path.join(root, "js/whatsapp-number.js"),
  `/* Generado desde lib/whatsapp/phone.mjs. No lo edites: cambia esa línea. */\nwindow.SECURLLAVE_WHATSAPP = "${match[1]}";\n`,
);

const { priceTokens } = await import(pathToFileURL(path.join(root, "lib/precios.mjs")).href);
const tokens = priceTokens();
const lines = Object.keys(tokens).sort().map((key) => `  ${JSON.stringify(key)}: ${JSON.stringify(tokens[key])}`);
writeFileSync(
  path.join(root, "js/precios-public.js"),
  `/* Generado desde lib/precios.mjs. No lo edites: cambia las cifras allí. */\nwindow.SECURLLAVE_PRECIOS = {\n${lines.join(",\n")}\n};\n`,
);
