/* The horizontal on-light lockup (identity approved 29 Nov 2026), read from the committed vector
   master for the share cards in card-brand.mjs. Kept in its own module so the card module's
   satori guard (scripts/test/satori-svg-internal.test.mjs) only ever sees satori's own SVG. */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const LOCKUP_MARKUP = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), "..", "brand", "identity-2026-11-29", "archv-horizontal-on-light.svg"),
  "utf8",
);

/** Width over height of the master's viewBox. */
export const LOCKUP_RATIO = (() => {
  const m = LOCKUP_MARKUP.match(/viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/);
  if (!m) throw new Error("lockup master has no viewBox");
  return Number(m[3]) / Number(m[4]);
})();
