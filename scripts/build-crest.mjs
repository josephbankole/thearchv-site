/* Build every brand asset the site serves, from the committed identity masters.
 *
 * Run it with `npm run crest`; it also runs first in `npm run build`, so a brand asset can never
 * drift from its source. No brand file in public/ is made by hand: edit the masters and re-run.
 *
 * SOURCE OF TRUTH: scripts/brand/identity-2026-11-29/*.svg
 *   The identity the founder approved on 29 November 2026: a bar beside THE over ARCHV (stacked),
 *   one line with a small raised THE (horizontal, for headers), and the bar and A (monogram).
 *   Copied unchanged from brand/identity-2026-11-29/v2/deliver/svg/, where build_identity.py
 *   makes them with outlined type, so nothing here depends on a font being installed. Never
 *   redraw the mark here: if a size or colourway is missing, make it in the kit and copy it in.
 *   The previous disc monogram is archived in scripts/brand/_superseded/.
 *
 * COLOURWAYS: on-light is ink and red, for the paper ground every page family uses. on-dark is
 *   cream and yellow, for the two surfaces that are dark by design (the infogram story cards and
 *   the /lab/ landing page, both through the crest-badge-ink files).
 *
 * WHAT IT WRITES
 *   public/brand/archv-*.svg      the lockups the pages draw (masthead, footer), served as files
 *   public/favicon.{svg,ico,png}  the red tile with the yellow stripe and the cream A
 *   public/apple-touch-icon.png   the same tile at 180, opaque (iOS puts a transparent icon on black)
 *   public/brand/archv-icon-{192,512}.png and public/site.webmanifest
 *   public/brand/archv-logo-512.png  the Organization logo in the JSON-LD (opaque square tile)
 *   LEGACY NAMES (crest-badge*, logo-badge*): the old monogram's file names, kept because pages
 *   outside this repo and old shares link them. They now carry the new monogram (bar and A,
 *   padded so a circle crop keeps it whole with one bar width of clear space), so nothing anywhere
 *   shows the old mark.
 */
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SRC = join(__dirname, "brand");
const PUBLIC = join(ROOT, "public");
const BRAND = join(PUBLIC, "brand");

const KIT = join(SRC, "identity-2026-11-29");
const master = (name) => readFileSync(join(KIT, `${name}.svg`), "utf8");

/** Give a master an explicit pixel size so sharp rasterises at that size, not at viewBox units. */
function sized(svg, w, h) {
  return svg.replace(/^<svg /, `<svg width="${w}" height="${h}" `);
}

/** Pad a lockup's viewBox to a square with `pad` viewBox units of clear space on every side.
    Only the viewBox changes; the drawing is the master's own. With `round`, the square is big
    enough that the circle inscribed in it still holds the whole mark plus the clear space: the
    old crest was a disc, and the places that show these files (the author fallback portrait, the
    infogram cards, the /lab/ reveal) crop them to a circle. */
function square(svg, pad, { round = false } = {}) {
  const m = svg.match(/viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/);
  if (!m) throw new Error("master has no viewBox");
  let [x, y, w, h] = m.slice(1).map(Number);
  x -= pad; y -= pad; w += 2 * pad; h += 2 * pad;
  const S = round ? Math.hypot(w - 2 * pad, h - 2 * pad) + 2 * pad : Math.max(w, h);
  x -= (S - w) / 2; y -= (S - h) / 2;
  return svg.replace(m[0], `viewBox="${x.toFixed(1)} ${y.toFixed(1)} ${S.toFixed(1)} ${S.toFixed(1)}"`);
}

async function png(svg, size, path) {
  await sharp(Buffer.from(sized(svg, size, size))).png({ compressionLevel: 9 }).toFile(path);
  return `${path.replace(ROOT + "/", "")} (${size}px)`;
}

async function webp(svg, size, path) {
  await sharp(Buffer.from(sized(svg, size, size))).webp({ quality: 92, alphaQuality: 100 }).toFile(path);
  return `${path.replace(ROOT + "/", "")} (${size}px)`;
}

/** Minimal ICO writer: an icon directory plus one embedded PNG per size (Vista+, every browser). */
function ico(images) {
  const head = Buffer.alloc(6);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = 6 + images.length * 16;
  const dir = [];
  for (const { size, data } of images) {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt8(0, 2);
    e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    dir.push(e);
    offset += data.length;
  }
  return Buffer.concat([head, ...dir, ...images.map((i) => i.data)]);
}

await mkdir(BRAND, { recursive: true });
const wrote = [];

/* ---------- lockups the pages draw, as SVG files (crisp at any pixel ratio) ---------- */
for (const name of [
  "archv-horizontal-on-light", // every masthead on the paper ground
  "archv-horizontal-on-dark", // for a dark or red surface
  "archv-stacked-on-light", // the front-page footer
  "archv-stacked-on-dark",
]) {
  await writeFile(join(BRAND, `${name}.svg`), master(name) + "\n");
  wrote.push(`public/brand/${name}.svg (vector)`);
}

/* ---------- the tile: favicons, touch icon, manifest icons, Organization logo ---------- */
const tile = master("archv-favicon");
await writeFile(join(PUBLIC, "favicon.svg"), tile + "\n");
wrote.push("public/favicon.svg (vector)");
wrote.push(await png(tile, 96, join(PUBLIC, "favicon.png")));
wrote.push(await png(tile, 180, join(PUBLIC, "apple-touch-icon.png")));
wrote.push(await png(tile, 192, join(BRAND, "archv-icon-192.png")));
wrote.push(await png(tile, 512, join(BRAND, "archv-icon-512.png")));
// Organization `logo` in the JSON-LD on every page family. Google reads it; an opaque square is
// safe on whatever it is composited onto.
wrote.push(await png(tile, 512, join(BRAND, "archv-logo-512.png")));

const icoSizes = [16, 32, 48];
const icoImages = [];
for (const size of icoSizes) {
  const data = await sharp(Buffer.from(sized(tile, size, size))).png({ compressionLevel: 9 }).toBuffer();
  icoImages.push({ size, data });
}
await writeFile(join(PUBLIC, "favicon.ico"), ico(icoImages));
wrote.push(`public/favicon.ico (${icoSizes.join("/")}px)`);

const manifest = {
  name: "The ARCHV",
  short_name: "The ARCHV",
  start_url: "/",
  background_color: "#F4F1EA",
  theme_color: "#F4F1EA",
  icons: [
    { src: "/brand/archv-icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/brand/archv-icon-512.png", sizes: "512x512", type: "image/png" },
  ],
};
await writeFile(join(PUBLIC, "site.webmanifest"), JSON.stringify(manifest, null, 2) + "\n");
wrote.push("public/site.webmanifest");

/* ---------- legacy file names, now carrying the new monogram ---------- */
// Clear space of one bar width (96 viewBox units in the monogram master) on every side.
const BAR = 96;
const monoLight = square(master("archv-monogram-on-light"), BAR, { round: true });
const monoDark = square(master("archv-monogram-on-dark"), BAR, { round: true });
for (const [name, size, fmt] of [
  ["crest-badge.png", 512, png],
  ["crest-badge@192.png", 192, png],
  ["crest-badge@512.png", 512, png],
  ["crest-badge-216.webp", 216, webp],
  ["crest-badge-400.webp", 400, webp], // the author page's fallback portrait
  ["logo-badge.png", 512, png],
  ["logo-badge-68.webp", 68, webp],
]) {
  wrote.push(await fmt(monoLight, size, join(BRAND, name)));
}
// Dark surfaces by design: the infogram story cards and the /lab/ landing page.
for (const [name, size] of [
  ["crest-badge-ink@512.png", 512],
  ["crest-badge-ink@192.png", 192],
]) {
  wrote.push(await png(monoDark, size, join(BRAND, name)));
}
// Was the Organization logo before archv-logo-512.png; kept opaque for any outside link to it.
wrote.push(await png(tile, 192, join(BRAND, "logo-badge@192.png")));

for (const line of wrote) console.log("✓ " + line);
console.log(`✓ brand: ${wrote.length} assets from scripts/brand/identity-2026-11-29/`);
