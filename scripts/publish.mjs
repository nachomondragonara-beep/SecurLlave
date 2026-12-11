import { cp, mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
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
