/* scripts/check-descriptions.mjs: warns about any built, indexable page whose
   <meta name="description"> runs past 155 characters (29 Dec 2026). It never fails the build: a
   desk's long standfirst must not hold up a deploy. sentenceDescription() keeps a single sentence
   over the cap whole rather than cutting it, and index.html and public/app/ are written by hand,
   so the built page is the only place every family can be measured. noindex pages are skipped:
   their descriptions never reach a results page.

   To fix one: `seoDescription` on a content page, a glossary entry or a lane front; a row in
   scripts/data/search-descriptions.json for a dated desk entry or a long read.

   Usage: node scripts/check-descriptions.mjs   (after `npm run build`) */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { DESC_MAX } from "./shared/page-shell.mjs";
import { isNoindexHtml } from "./shared/noindex-list.mjs";

const DIST = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
if (!existsSync(DIST)) {
  console.warn("[check-descriptions] WARN: dist/ does not exist, nothing checked. Run npm run build first.");
  process.exit(0);
}

const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const over = [];
let checked = 0;
for (const f of readdirSync(DIST, { recursive: true })) {
  if (!f.endsWith(".html")) continue;
  const html = readFileSync(join(DIST, f), "utf8");
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  if (desc === undefined || isNoindexHtml(html)) continue;
  checked++;
  const length = desc.replace(/&(?:amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e]).length;
  if (length > DESC_MAX) over.push({ path: `/${f.replace(/index\.html$/, "")}`, length });
}

over.sort((a, b) => b.length - a.length || (a.path < b.path ? -1 : 1));
if (over.length) {
  console.warn(`[check-descriptions] WARN: ${over.length} of ${checked} indexable page(s) have a description over ${DESC_MAX} characters:`);
  for (const p of over) console.warn(`  ${p.length}  ${p.path}`);
} else {
  console.log(`[check-descriptions] OK: all ${checked} indexable page descriptions are ${DESC_MAX} characters or fewer.`);
}
