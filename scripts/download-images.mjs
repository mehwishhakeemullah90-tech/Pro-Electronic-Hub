// Downloads the official Haier square product photos listed in data/products.json
// into public/images/products/ using the exact filenames the website expects.
//
//   Usage (Node 18 or newer):   node scripts/download-images.mjs
//   Re-download everything:     node scripts/download-images.mjs --force
//
// The photos are saved exactly as Haier publishes them: no cropping,
// resizing or editing. Make sure you have permission to use them.

import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const force = process.argv.includes("--force");
const data = JSON.parse(await readFile(join(root, "src", "data", "products.json"), "utf8"));
const items = data.products.filter((p) => p.image && p.imageSource);

const exists = (f) => access(f).then(() => true, () => false);
let ok = 0, skipped = 0, failed = [];

console.log(`Downloading ${items.length} official product photos…\n`);
await mkdir(join(root, "public", "images", "products"), { recursive: true });

for (const p of items) {
  const target = join(root, "public", p.image);
  if (!force && (await exists(target))) { skipped++; continue; }
  try {
    // A plain request without a Referer header – the same as opening the link in a browser tab.
    const res = await fetch(p.imageSource, { headers: { "User-Agent": "Mozilla/5.0 (PEH catalogue image download)" } });
    const type = res.headers.get("content-type") || "";
    if (!res.ok || !type.startsWith("image/")) throw new Error(`HTTP ${res.status} ${type}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 2000) throw new Error(`file too small (${buf.length} bytes)`);
    await writeFile(target, buf);
    ok++;
    console.log(`✓ ${p.model.padEnd(30)} → ${p.image}`);
  } catch (err) {
    failed.push(`${p.model}: ${err.message}`);
    console.log(`✗ ${p.model.padEnd(30)} ${err.message}`);
  }
}

console.log(`\nDone. Downloaded ${ok}, already present ${skipped}, failed ${failed.length}.`);
if (failed.length) {
  console.log("\nThese can be saved by hand from the official page (right-click → Save image as):");
  failed.forEach((f) => console.log("  - " + f));
  process.exitCode = 1;
}
