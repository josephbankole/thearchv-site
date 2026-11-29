/* scripts/make-og.mjs: the site-wide 1200x630 share card, public/og.jpg.

   This is the fallback og:image for every page that has no card of its own: the front page, the
   three lane fronts, the sport sections, /reads/, the glossary, standards, the author page, the
   daily archive game, the hand-built pages under public/, and any article whose own card failed
   to render. One image, seen far more often than any single article card.

   Since 29 November 2026 it is the link-preview image from the identity kit the founder approved
   that day (the stacked lockup, cream and yellow on the textured red ground), committed unchanged
   at scripts/brand/identity-2026-11-29/archv-og-1200x630.png. This script only turns it into the
   JPEG every page already links, so no og:image URL had to change. Never redraw it here; make a
   new one in brand/identity-2026-11-29/v2 (compose.py) and copy it in.

   Not part of `npm run build`: the output is a committed asset in public/, so this runs by hand
   (`npm run og`) when the card itself changes. Nothing outside this repo is read. */
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "scripts", "brand", "identity-2026-11-29", "archv-og-1200x630.png");
const OUT = join(ROOT, "public", "og.jpg");

const meta = await sharp(SRC).metadata();
if (meta.width !== 1200 || meta.height !== 630) throw new Error(`og source is ${meta.width}x${meta.height}, want 1200x630`);
await sharp(SRC).flatten({ background: "#8B1A1F" }).jpeg({ quality: 88, mozjpeg: true }).toFile(OUT);
console.log("✓ public/og.jpg (1200x630) from scripts/brand/identity-2026-11-29/archv-og-1200x630.png");
