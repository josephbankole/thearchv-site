/* The horizontal lockups (identity approved 29 Nov 2026), read from the committed vector masters.
   On-light (ink and red) is for the share cards in card-brand.mjs; on-dark (cream and yellow) is
   for the navy infogram story cards (founder, 2 Dec 2026: "i dont want to see the old logo anymore
   on the app"). Kept in its own module so the card module's satori guard
   (scripts/test/satori-svg-internal.test.mjs) only ever sees satori's own SVG. Never redraw either
   mark here: the masters are copied unchanged from brand/identity-2026-11-29/v2/deliver/svg/. */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const MASTERS = join(dirname(fileURLToPath(import.meta.url)), "..", "brand", "identity-2026-11-29");

const readMaster = (name) => readFileSync(join(MASTERS, `${name}.svg`), "utf8");

/** Width over height of a master's viewBox. */
function ratioOf(markup, name) {
  const m = markup.match(/viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/);
  if (!m) throw new Error(`${name} master has no viewBox`);
  return Number(m[3]) / Number(m[4]);
}

/** On-light: ink type, red bar. The share cards' masthead. */
export const LOCKUP_MARKUP = readMaster("archv-horizontal-on-light");
export const LOCKUP_RATIO = ratioOf(LOCKUP_MARKUP, "archv-horizontal-on-light");

/** On-dark: cream type, yellow bar and THE. The infogram story cards' header. */
export const LOCKUP_ON_DARK_MARKUP = readMaster("archv-horizontal-on-dark");
export const LOCKUP_ON_DARK_RATIO = ratioOf(LOCKUP_ON_DARK_MARKUP, "archv-horizontal-on-dark");

/* Where the type sits inside both horizontal masters (they share one geometry, only the fills
   differ): the viewBox runs from y -798.1 to 110.1 and the ARCHV caps stand on y 0, so the
   baseline is 110.1 / 908.2 of the height up from the bottom edge. The bar runs the full height
   and is what hangs below. A caller lining the mark up with live type uses this. */
export const LOCKUP_BASELINE_FROM_BOTTOM = 110.1 / 908.2;
