/* search-descriptions.mjs: hand-written meta descriptions for desk entries and long reads whose
   own opening sentence runs past the 155-character cap (29 Dec 2026). The text of both families
   lives in src/data files the desks write straight to main, so the short lines sit in
   scripts/data/search-descriptions.json, keyed by page path. Search only: the visible page,
   og:description and the JSON-LD keep the full sentence.

   Each row holds the sentence it was written from. A desk that corrects a standfirst changes that
   sentence, the row stops applying and the page falls back to the shared rule, with a warning. */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const TABLE = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "..", "data", "search-descriptions.json"), "utf8")).byPath;

// The short line for `path`, or null when it has none or `source` is no longer what it summarises.
export function searchDescription(path, source, { table = TABLE, warn = (m) => console.warn(m) } = {}) {
  const row = Object.hasOwn(table, path) ? table[path] : null;
  if (!row) return null;
  const flat = (s) => String(s ?? "").trim().replace(/\s+/g, " ");
  if (flat(row.from) === flat(source)) return row.description;
  warn(`[search-descriptions] WARN: ${path} has changed since its short description was written, so it is not used. Rewrite it or drop the row in scripts/data/search-descriptions.json.`);
  return null;
}
