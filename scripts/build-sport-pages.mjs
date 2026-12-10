/* build-sport-pages.mjs — the section fronts for the non-football sports. (/football/ was a
   courtesy alias written here until 3 Dec 2026; it is a real Vite page now, football/index.html.) Deliberately a lighter template than the football homepage
   (no WebGL hero, no poster archive): a section header, editorial holding copy while a desk is
   still empty, a Question Desk lane row, and a day rail per lane once entries exist. Runs after
   `vite build` (see package.json "build"); the same page shell as the lane and article pages so
   the masthead, sport tab row, footer and brand styles never drift. Football keeps every existing
   URL; this script adds no football content. */
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadDayData } from "./shared/day-data.mjs";
import {
  SITE, esc, escAttr, longDate, clampTitle, clampDescription,
  SPORTS, sportByKey, lanesForSport, SPORT_DESK_COPY, cardArt,
  masthead, sportIcon, deskNav, footer, documentShell, ROBOTS_INDEXABLE, ROBOTS_NOINDEX_FOLLOW,
  cspMeta, MASTHEAD_SCRIPT_HASH, POSTHOG_SCRIPT_HASH, RSS_LINK, entrySeg
} from "./shared/page-shell.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.env.CONTENT_OUT || join(ROOT, "dist");

// Both inline scripts on this page family (masthead toggle + PostHog loader) are static, so one
// CSP covers every sport section page — same as the lane pages.
// The Wire strip and the compact table blocks (design-final D1): rendered from the daily content
// files, placed after our own lede behind a rule, and '' when there is nothing current to show.
import { loadDaily } from "./wire/lib/content.mjs";
import { renderWireStrip, renderTablesStrip } from "./wire/lib/render.mjs";
const DAILY = loadDaily();

const PAGE_CSP = cspMeta({ scripts: [MASTHEAD_SCRIPT_HASH, POSTHOG_SCRIPT_HASH], posthog: true });

/* ---------- the new sports' day data, through scripts/shared/day-data.mjs (the one loader for
   src/data/*.ts; it also owns the newest-first sort every generator here relies on). Empty
   arrays today for some of these; the desks open one entry at a time. ---------- */
const { sportDays: DAYS } = await loadDayData();

// Editorial copy per sport comes from SPORT_DESK_COPY in the shared page shell (one source, also
// used by the lane fronts and the search index): `about` is what the desk covers, with no cadence
// and no date in it, and it is the page's meta, og, twitter and JSON-LD description. It is NOT
// printed in the header (see renderSection). `holding` is the honest empty-state paragraph shown
// until the first entry lands.
const COPY = SPORT_DESK_COPY;

// A lane's entries as whole-card links, reusing the lane-card styling from pageStyles(). Matches
// build-lane-pages.mjs's laneCard so a sport section and a lane front render identically.
function laneCard(entry, sportKey, laneKey) {
  const avatar = cardArt(entry);
  return `<li><a class="lane-card" href="/${sportKey}/${laneKey}/${entrySeg(entry)}/">${avatar}<span class="lane-card__body"><span class="lane-card__kicker">${esc(entry.day)} · ${esc(longDate(entry.date))}</span><span class="lane-card__headline">${esc(entry.headline)}</span><span class="lane-card__dek">${esc(entry.dek)}</span></span></a></li>`;
}

function renderSection(sport) {
  const url = `${SITE}/${sport.urlBase}/`;
  const days = DAYS[sport.key] || [];
  const copy = COPY[sport.key];
  const lanes = lanesForSport(sport.key); // single Question Desk lane for the new sports
  const laneKey = sport.lanes[0];

  // Empty desk: the honest holding paragraph. With entries: the day rail as whole-card links.
  const rail = days.length
    ? `<ul class="lane-list" aria-label="${escAttr(sport.label)} Question Desk, newest first">
        ${days.map((e) => laneCard(e, sport.urlBase, laneKey)).join("\n        ")}
      </ul>`
    : `<div class="sport-holding"><p>${esc(copy.holding)}</p></div>`;

  const pageTitle = `${sport.label}: the Question Desk · The ARCHV`;
  const socialTitle = `${sport.label} · The ARCHV`;

  return `${documentShell({
  title: clampTitle(pageTitle.split(" \u00b7 ")),
  metaDescription: clampDescription(copy.about),
  description: copy.about,
  socialTitle,
  // An empty desk (no entries yet) is noindex,follow and has no sitemap row (build-content.mjs
  // filters on the same day list), so a section that has not filed is never offered to search as a
  // one-line page. It flips to indexable on the first build after the first entry (10 Dec 2026).
  robots: days.length ? ROBOTS_INDEXABLE : ROBOTS_NOINDEX_FOLLOW,
  canonical: url,
  ogUrl: url,
  ogType: "website",
  ogImage: `${SITE}/og.jpg`,
  csp: PAGE_CSP,
  jsonLd: {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `${sport.label} \u00b7 The ARCHV`,
        description: copy.about,
        url,
        inLanguage: "en-GB",
        isPartOf: { "@type": "WebSite", name: "The ARCHV", url: `${SITE}/` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: sport.label, item: url },
        ],
      },
    ],
  },
})}
<body>
  ${masthead(sport.key)}
  ${deskNav(laneKey, sport.key)}
  <main class="wrap wrap--wide" id="main">
    <section class="sport-head">
      <p class="breadcrumb"><a href="/">The ARCHV</a> / ${esc(sport.label)}</p>
      <div class="sport-head__title">${sportIcon(sport.key)}<h1>${esc(sport.label)}</h1></div>
      ${renderWireStrip(DAILY.wire, sport.key, DAILY.today)}
      ${renderTablesStrip(DAILY.tables, sport.key, DAILY.today)}
      ${rail}
    </section>
  </main>
  ${footer()}
</body>
</html>
`;
}

// /football/ is a real page since 3 Dec 2026 (football/index.html, built by Vite with the landing
// page), so the courtesy alias that used to be written here is gone.

/* ---------- write pages ---------- */
let count = 0;
for (const sport of SPORTS) {
  if (sport.key === "football") continue; // football lives at the root, not a section page
  const dir = join(OUT, sport.urlBase);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), renderSection(sport));
  count++;
}

console.log(`[build-sport-pages] wrote ${count} sport section page(s) to ${OUT}`);
