import { readFileSync, writeFileSync } from "node:fs";
import { Resvg } from "@resvg/resvg-js";

const fonts = [
  "/usr/share/fonts/truetype/macos/Inter-Regular.ttf",
  "/usr/share/fonts/truetype/macos/Inter-Bold.ttf",
  "/usr/share/fonts/truetype/macos/Inter-SemiBold.ttf",
];

for (const name of ["puertas", "cerraduras"]) {
  const svg = readFileSync(new URL(`../img/whatsapp/${name}.svg`, import.meta.url));
  const png = new Resvg(svg, {
    fitTo: { mode: "width", value: 1200 },
    font: { fontFiles: fonts, loadSystemFonts: false, defaultFontFamily: "Inter" },
  }).render().asPng();
  const out = new URL(`../img/whatsapp/${name}.png`, import.meta.url);
  writeFileSync(out, png);
  console.log(name, png.length);
}
