/* check-no-etsy.mjs: no built page or feed links Etsy (founder, 3 Dec 2026: "Remove Etsy"), and
   none links one of the deactivated Etsy listings (2026-11-25). shop.thearchv.ca is the only shop.

   Walks every .html, .json, .xml and .txt file under dist/, so it has to run once the LAST page
   builder has written its output: in `npm run build` it sits after build-noindex-list.mjs. Until
   3 Dec 2026 these two walks lived in scripts/test/home-feeds.test.mjs, which runs straight after
   build-feed.mjs, before /about/, /posters/, the article, day, lane, answer, sport, glossary,
   daily, duel and scores pages, feed.xml, the news sitemap and search-index.json exist, so in CI
   they never saw most of the site (review of 3 Dec 2026). The test file still imports
   `etsyProblems` so a hand run of `npm run test:home` against a finished dist checks the same thing.

   JavaScript bundles are not scanned on purpose: src/analytics.ts keeps the `etsy_click` selector
   (`a[href*="etsy.com/listing"]`) because the dashboards read that event name. It matches nothing.
   DIST points the check at another build. Exits non-zero on any hit. */
import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

// The Etsy listings that are not live since 2026-11-25. No built page and no feed may link one.
export const DEAD_LISTINGS = [
  "4527680418", "4527296455", "4594017483", "4517396908", "4517398702", "4517399720", "4521778670",
  "4521798833", "4521798166", "4521795943", "4521790986", "4521787127", "4527673755", "4517424545",
  // The five Manchester United Women listings, already unavailable on Etsy on 2026-11-25.
  "4539752764", "4539751302", "4539732851", "4539731211", "4539743978",
];

/** Every built page or feed under `dist` that links Etsy, as { file, what } rows. */
export function etsyProblems(dist) {
  const problems = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) { walk(full); continue; }
      if (!/\.(html|json|xml|txt)$/.test(name)) continue;
      const text = readFileSync(full, "utf8");
      const file = full.slice(dist.length);
      for (const id of DEAD_LISTINGS) if (text.includes(`listing/${id}`)) problems.push({ file, what: `deactivated listing ${id}` });
      if (/etsy\.com/i.test(text)) problems.push({ file, what: "links etsy.com" });
    }
  };
  walk(dist);
  return problems;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const dist = process.env.DIST || join(ROOT, "dist");
  if (!existsSync(dist)) {
    console.error(`[check-no-etsy] ${dist} does not exist; run the build first.`);
    process.exit(1);
  }
  const problems = etsyProblems(dist);
  if (problems.length) {
    console.error(`[check-no-etsy] ${problems.length} built file(s) link Etsy:`);
    for (const p of problems) console.error(`  ${p.file}: ${p.what}`);
    process.exit(1);
  }
  console.log("[check-no-etsy] no built page or feed links Etsy");
}
