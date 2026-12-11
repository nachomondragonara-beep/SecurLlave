import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = readFileSync(path.join(root, "lib/whatsapp/phone.mjs"), "utf8");
const match = source.match(/export const WHATSAPP_PUBLIC_NUMBER = "(\d+)"/);
if (!match) throw new Error("No está WHATSAPP_PUBLIC_NUMBER en lib/whatsapp/phone.mjs");
const body = `/* Generado desde lib/whatsapp/phone.mjs. No lo edites: cambia esa línea. */\nwindow.SECURLLAVE_WHATSAPP = "${match[1]}";\n`;
writeFileSync(path.join(root, "js/whatsapp-number.js"), body);
