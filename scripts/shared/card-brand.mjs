/* scripts/shared/card-brand.mjs — the white system, for the images.

   Every share card the build renders (the per-article OG pair in build-article-pages.mjs, the
   player-duel card in build-duel-pages.mjs, the site-wide /og.jpg in make-og.mjs) used to be
   navy, cream and gold, drawn from three separate copies of the same hex codes. The site flipped
   to a white ground in phase 2A and the cards did not, so a shared link previewed as a different
   publication from the page it opened.

   This is the one place the card palette and the card fonts live now. The values MIRROR the
   :root block in pageStyles() (scripts/shared/page-shell.mjs), src/style.css and
   public/content.css; none of those files import each other, so a colour change is four edits and
   this comment is the map. Contrast on the two that carry words: ink on the ground is 13.78:1,
   accent ink on the ground is 5.58:1 (the ground moved from white to warm paper on 2026-10-13).

   Fonts are static TTF instances committed at scripts/fonts/. satori does not take variable fonts
   well and cannot read woff2 at all, which is why Anton-Regular.ttf sits there as a TTF
   decompressed from the very woff2 the site itself serves — same version, same outlines, so a
   headline on a card is the headline on the page.

   NOTE, since the render pipeline moved in here (see the bottom of the file): this module now
   pulls satori, resvg and sharp. That is fine for the four card generators, which all had them
   already, and it is the reason scripts/shared/infogram.mjs still carries its own copies of the
   `div`/`text` helpers rather than importing these. That module is imported by build-feed.mjs and
   states its own rule about staying free of the render stack; importing from here would break it. */
import { readFileSync, existsSync, mkdirSync, writeFileSync, renameSync, utimesSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import sharp from "sharp";
import {
  LOCKUP_MARKUP,
  LOCKUP_RATIO,
  LOCKUP_ON_DARK_MARKUP,
  LOCKUP_ON_DARK_RATIO,
  LOCKUP_BASELINE_FROM_BOTTOM,
} from "./brand-lockup.mjs";

const CARD_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const FONTS_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "fonts");

export const CARD = {
  bg: "#F4F1EA",
  bgSunken: "#EAE6DC",
  ink: "#1E223D",
  inkSoft: "#3C4163",
  inkMuted: "#4C5176",
  accentFill: "#F54F1B",
  accentInk: "#B23109",
  rule: "#D9D3C5",
  ruleSoft: "#E7E2D6",
};

// The soft lift under the masthead, as the page draws it: a wash of the sunken grey off the top
// edge, gone by two thirds down. Same gesture as body's background-image in pageStyles().
export const CARD_GROUND = `radial-gradient(at 50% -30%, ${CARD.bgSunken} 0%, ${CARD.bg} 62%)`;

export const CARD_FONTS = [
  { name: "Anton", data: readFileSync(join(FONTS_DIR, "Anton-Regular.ttf")), weight: 400, style: "normal" },
  { name: "Fraunces", data: readFileSync(join(FONTS_DIR, "Fraunces-SemiBold.ttf")), weight: 600, style: "normal" },
  { name: "Inter Tight", data: readFileSync(join(FONTS_DIR, "InterTight-Regular.ttf")), weight: 400, style: "normal" },
  { name: "Inter Tight", data: readFileSync(join(FONTS_DIR, "InterTight-SemiBold.ttf")), weight: 600, style: "normal" },
];

/* ---------- satori tree helpers ----------
   satori takes React-element-shaped plain objects. These two keep the card code readable without
   pulling JSX or a transform into the build. */
export const div = (style, children) => ({ type: "div", props: { style, children } });
export const text = (style, value) => ({ type: "div", props: { style, children: String(value) } });

/** The accent hairline, as a card-width bar. The page draws it 3px under the masthead; a 1200px
    card needs more weight to read as the same mark at share-preview size. */
export const accentRule = (width, height = 10) =>
  div({ display: "flex", width, height, backgroundColor: CARD.accentFill }, []);

/** The ARCHV: the horizontal lockup on the paper ground, as the masthead draws it (identity of
    29 November 2026). Drawn from the committed vector master, never as live type, so the card and
    the page carry the same mark. resvg rasterises it once at 3x the card height and the PNG rides
    in as a data URI (the master is read in brand-lockup.mjs).
    `size` keeps its old meaning, the cap size the type wordmark was set at, so callers are unchanged. */
const lockupPng = new Map();
export function wordmark(size = 34) {
  const height = Math.round(size * 1.1);
  const width = Math.round(height * LOCKUP_RATIO);
  if (!lockupPng.has(height)) {
    const png = new Resvg(LOCKUP_MARKUP, { fitTo: { mode: "height", value: height * 3 } }).render().asPng();
    lockupPng.set(height, `data:image/png;base64,${Buffer.from(png).toString("base64")}`);
  }
  return { type: "img", props: { src: lockupPng.get(height), width, height, style: { display: "flex", width, height } } };
}

/** The on-dark horizontal lockup (cream and yellow) for the navy infogram story cards, as a PNG
    data URI plus its drawn size at `height` px, and `baseline`: how far the ARCHV baseline sits
    above the image's bottom edge, in px, so the card can line live type up with it. Same route as wordmark(): resvg rasterises the
    committed master at 3x and the PNG rides into satori, never the SVG itself. Returned as data
    rather than a satori node because scripts/shared/infogram.mjs builds the tree and must stay
    free of the render stack (build-feed imports it); build-infograms.mjs passes this in. */
const onDarkPng = new Map();
export function lockupOnDark(height = 38) {
  const h = Math.round(height);
  const width = Math.round(h * LOCKUP_ON_DARK_RATIO);
  if (!onDarkPng.has(h)) {
    const png = new Resvg(LOCKUP_ON_DARK_MARKUP, { fitTo: { mode: "height", value: h * 3 } }).render().asPng();
    onDarkPng.set(h, `data:image/png;base64,${Buffer.from(png).toString("base64")}`);
  }
  return { src: onDarkPng.get(h), width, height: h, baseline: h * LOCKUP_BASELINE_FROM_BOTTOM };
}

/* ---------- the render pipeline ----------
   Every card in the build is satori to SVG, then resvg to PNG, at the tree's own width. Four
   generators each wrote that pair out by hand (build-article-pages.mjs, build-duel-pages.mjs,
   make-og.mjs, build-infograms.mjs), along with four copies of the sharp call that turns the
   240px brand webp heads into something the SVG stack can read. They are here now.

   renderCard IS DELIBERATELY PALETTE-AGNOSTIC. It rasterises the tree it is handed and nothing
   more: no ground, no colours, no wordmark applied on the way through. The infogram story cards
   are a founder-approved NAVY poster format and are not on the white system, so folding CARD or
   CARD_GROUND into this function would either break them or force them off the shared path.
   Same reason `fonts` is an argument: the infograms carry no Anton and pass their own set.

   ERROR POLICY LIVES AT THE CALL SITE, NOT HERE. CLAUDE.md is explicit that a card failure logs
   and that page falls back to the static /og.jpg, and that it never fails the build. Both
   functions below throw on a real failure so each generator's own try/catch keeps deciding what
   that means. artPng returns null only for the one non-failure: no art to draw. */

/* The card cache (site review, 29 Dec 2026). Every deploy redrew about 1,400 cards, nearly all of
   them unchanged, and that was most of the wait before a new story went live. A finished PNG is kept
   under a hash of everything that decides its pixels: the whole tree (art bytes included), the size,
   the fonts, and the lockfile, which pins satori and resvg. Anything different draws a new card. The
   folder is outside dist, the deploy workflow carries it between runs, and an unreadable or missing
   file just means the card is drawn again. */
const CACHE_DIR = process.env.CARD_CACHE_DIR || join(CARD_ROOT, "node_modules", ".cache", "share-cards");
let cacheSalt = "";
function cardCachePath(tree, width, height, fonts) {
  if (!cacheSalt) {
    const h = createHash("sha256").update(readFileSync(join(CARD_ROOT, "package-lock.json")));
    for (const f of CARD_FONTS) h.update(`${f.name}|${f.weight}|${f.style}|`).update(Buffer.from(f.data));
    cacheSalt = h.digest("hex");
  }
  if (fonts !== CARD_FONTS) return null;
  return join(CACHE_DIR, `${createHash("sha256").update(cacheSalt).update(JSON.stringify([width, height, tree])).digest("hex")}.png`);
}

/** satori -> resvg -> PNG bytes. `width` doubles as the raster width, which is what every caller
    wanted: the cards are drawn at their final pixel size, never scaled. */
export async function renderCard(tree, { width, height, fonts = CARD_FONTS }) {
  const cached = cardCachePath(tree, width, height, fonts);
  if (cached && existsSync(cached)) {
    try {
      const png = readFileSync(cached);
      // The workflow drops cards no build has used for a month, so a hit counts as a use.
      utimesSync(cached, new Date(), new Date());
      if (png.length > 1000) return png;
    } catch { /* draw it again */ }
  }
  const svg = await satori(tree, { width, height, fonts });
  const png = new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
  if (cached) {
    try {
      mkdirSync(CACHE_DIR, { recursive: true });
      writeFileSync(`${cached}.${process.pid}.tmp`, png);
      renameSync(`${cached}.${process.pid}.tmp`, cached);
    } catch { /* the cache is only a saving */ }
  }
  return png;
}

/** A banked head or badge as PNG bytes, ready to be inlined as a data URI. satori and resvg
    cannot read webp and the head bank is 240px webp, so sharp converts on the way in — sharp
    reads webp perfectly well, it is only the SVG stack that does not.

    `size` is the square cover crop. `flatten` composites the alpha over white, which the
    white-system cards want (a transparent head inside a white disc) and the navy infograms do
    not. Returns null when there is nothing to draw: no path, or the file is not on disk. Note
    that the resize takes no `background`: under `fit: "cover"` there is never any padding to
    fill, so the option two of these callers passed was doing nothing (verified byte-identical). */
/** True for a file on the photo shelf (public/photos/), in any spelling of the path. */
export const isPhotoPath = (p) => /(^|[\\/])photos[\\/]/.test(String(p));

export async function artPng(path, { size = 600, flatten = true } = {}) {
  if (!path || !existsSync(path)) return null;
  // Every share card (article, read, explainer, glossary, duel) paints its art through here, and a
  // share card is redistributed off the site with no credit on it. A Commons photograph never
  // goes on one (founder ruling, 21 Nov 2026): throw, so the bug is loud rather than shipped.
  if (isPhotoPath(path)) throw new Error(`[card-brand] refusing a photograph on a share card: ${path}`);
  const pipeline = sharp(path).resize(size, size, { fit: "cover" });
  return (flatten ? pipeline.flatten({ background: { r: 255, g: 255, b: 255 } }) : pipeline)
    .png()
    .toBuffer();
}
