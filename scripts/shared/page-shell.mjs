/* scripts/shared/page-shell.mjs — shared bits for the self-contained static page family
   (per-article pages, lane index pages): brand CSS, masthead/footer markup, escaping helpers
   and the lane registry. Both scripts/build-article-pages.mjs and scripts/build-lane-pages.mjs
   import from here so the two page types stay visually and structurally in lockstep (same
   masthead, same CSP-exempt inline-style pattern per thearchv-site/CLAUDE.md "Per-article
   pages"). Not used by the homepage bundle (src/), which stays CSP-clean and router-free. */
import { createHash } from "node:crypto";
import { entryArt, photoCreditHtml } from "./illustrated.mjs";
export { photoCreditHtml };
import { sentences } from "./sentences.mjs";
import { thumbImgAttrs } from "./thumbs.mjs";
import { readFileSync } from "node:fs";
import { SPORT_ICON_ALT, sportGlyph } from "../icons/markup.mjs";
import { marginArt } from "./margin-art.mjs";
import { THIRD_PARTY_LOGOS, PL_NOTICE, COMP_LOGO_CSS } from "./logos.mjs";
import { TEAM_CREST_CSS } from "./crests.mjs";

/* The footer legal line was removed on 3 Dec 2026 (founder: footer to About, RSS, X, LinkedIn and
   YouTube only; /about/ keeps only what the law needs). The Premier League notice now sits beside
   each Premier League logo (plNotice() in logos.mjs) and on /about/. */

export const SITE = "https://thearchv.ca";
export const POSTHOG_KEY = "phc_kg8nXCp4TJMcRjBQAVZTQoubijYWeBRMHU9PHYgiUagm";

// LIVE 2026-07-16. Country-neutral URL: Apple geo-redirects each visitor to their
// own storefront (app is live in CA/US/GB and beyond). See FLIP-DAY.md for history.
export const APP_STORE_URL = "https://apps.apple.com/app/id6786508653";
// The shop (2026-11-24): our own Shopify store, fulfilled by Printful. Every GENERAL Shop link
// (masthead panel, the Shop tab at the end of the sport tab row, footers) points here, as a plain
// same-window link because it is our own domain. Since 2026-11-25 the front page's shop tiles, the
// four final posters on /posters/ and the app storefront link product pages here too. Since
// 3 Dec 2026 ("Remove Etsy") this is the only shop: nothing on the site or in a feed links Etsy
// (see scripts/build-feed.mjs for the app).
export const SHOP_URL = "https://shop.thearchv.ca";

// The ARCHV Dispatch is PAUSED (founder, D-2026-10-06a). On 12 Oct 2026 the founder approved
// taking every Dispatch ask off the site: the masthead "Subscribe to the Dispatch" slot, the
// footer link and the inline email capture all became the app download (APP_STORE_URL above),
// and /dispatch/ became a noindex paused notice pointing at /reads/. The Substack URL survives
// only in ORG_SAMEAS below, because the publication still exists (paused, not deleted) and is
// the same entity. Do not bring a subscribe link back until the founder unpauses it by word.

// The named author and editor of The ARCHV (founder decision, 2026-07-21; name FROZEN as
// "Joseph Bankole" by founder ruling 2026-08-04 - do not vary it, and never introduce a second
// spelling anywhere on the site). Single source of truth for both halves of the byline: the
// visible "By ..." line on every article page and the Person object in that page's NewsArticle
// JSON-LD. Google News and news aggregators want a named person rather than a masthead.
//
// AUTHOR_URL was https://josephbankole.ca until 2026-08-04, then the on-site author page
// /authors/joseph-bankole/. Since 2026-10-19 the profile is a section of the one About page
// (scripts/build-about-page.mjs), so AUTHOR_URL is /about/#joseph-bankole and the old author URL
// is a redirect stub. josephbankole.ca is NOT dropped: it stays in AUTHOR_SAMEAS below, so the two
// profiles remain linked as one entity. Change these here and every generated page follows.
// 3 Dec 2026: the profile section left /about/ (founder: keep only what the law needs), so the
// Person's url is josephbankole.ca again.
export const AUTHOR_NAME = "Joseph Bankole";
export const AUTHOR_PERSONAL_URL = "https://josephbankole.ca";
export const AUTHOR_URL = AUTHOR_PERSONAL_URL;
// The Person's sameAs: the profiles OFF this site that are the same man. The on-site profile
// (/about/#joseph-bankole) is the Person's url, so it is not repeated in its own sameAs (search
// plan 3.6, 2026-09-27). Order is stable so the JSON-LD diff stays readable.
export const AUTHOR_LINKEDIN_URL = "https://www.linkedin.com/in/joseph-bankole/";
export const AUTHOR_SAMEAS = [AUTHOR_PERSONAL_URL, AUTHOR_LINKEDIN_URL];

/* ---------- one Organization, one Person (search plan 3.6, week 2, 2026-09-27) ----------
   Before this the Organization was declared under three ids (#org, #organization on /about/ and
   /corrections/, and an anonymous node on /standards/) and Joseph under two Person ids. Every
   generated page now takes its node from here, and the one hand-built page left that carries it,
   index.html, holds a copy of ORG_NODE's fields: change one, change both (/about/ and
   /corrections/ were hand-built copies too until both became the generated /about/, 2026-10-19).
   ORG_NODE.founder is written out with type and name as well as the @id, so a page that carries the
   Organization but not the full Person still describes him without minting a second Person id.
   An email field is added only once a thearchv.ca mailbox exists (founder item, plan 3.8).

   The policy URLs point into the one About page (2026-10-19): /about/#how-we-verify,
   #standards, #corrections and #report. The old /standards/, /corrections/, /privacy/ and
   /authors/joseph-bankole/ URLs are redirect stubs written by scripts/build-about-page.mjs.
   PERSON_ID deliberately KEEPS the legacy /authors/joseph-bankole/#person IRI while the Person's
   url moves to /about/#joseph-bankole: an @id is a name, not a link, and keeping it means no
   entity churn for search engines that already know him by it. */
export const ORG_ID = `${SITE}/#org`;
export const PERSON_ID = `${SITE}/authors/joseph-bankole/#person`;
export const ORG_REF = { "@id": ORG_ID };
export const PERSON_REF = { "@type": "Person", "@id": PERSON_ID, name: AUTHOR_NAME, url: AUTHOR_URL };
export const ORG_NODE = {
  "@type": "NewsMediaOrganization",
  "@id": ORG_ID,
  name: "The ARCHV",
  alternateName: ["THE ARCHV", "ARCHV", "The ARCHV FC", "thearchvfc"],
  url: `${SITE}/`,
  foundingDate: "2026",
  description:
    "An independent illustrated sports publication: a daily football desk, question pages on the NFL, Formula 1, tennis, golf, basketball, baseball, hockey, boxing and MMA, and long reads on the systems behind the games. Every desk entry names its sources, and every player image is our own illustration or a credited free-licence photograph.",
  logo: { "@type": "ImageObject", url: `${SITE}/brand/archv-logo-512.png`, width: 512, height: 512 },
  image: `${SITE}/og.jpg`,
  founder: PERSON_REF,
  // The policy URLs point at the standards and corrections sections of /about/, restored on
  // 3 Dec 2026 (founder: "Restore both"). Funding and masthead stay off; those sections are gone.
  publishingPrinciples: `${SITE}/about/#standards`,
  verificationFactCheckingPolicy: `${SITE}/about/#how-we-verify`,
  correctionsPolicy: `${SITE}/about/#corrections`,
  actionableFeedbackPolicy: `${SITE}/about/#report`,
  sameAs: null, // filled below, once ORG_SAMEAS is defined
};

/* ---------- the byline on automated pages (Decision 1, approved 2026-09-23) ----------
   Routine desk entries and question pages are made by the desks, not typed by a person, so they
   carry "The ARCHV Desk" and an Organization author. The Person byline is kept for pieces Joseph
   wrote himself. The disclosure names no model and no vendor, and it renders on dated pages and
   /about/#how-made only, never on /shop/, /posters/, a pack page or a home store rail
   (D-2026-09-12k). /standards/#how-made, the old target, is a stub that carries the fragment. */
export const DESK_BYLINE = "The ARCHV Desk";
export const HOW_MADE_PATH = "/about/#standards";
export const DESK_DISCLOSURE =
  "Drafted with automated writing tools from the sources named on this page, and checked before it could publish.";

// The ARCHV's official profiles, for the Organization sameAs entity graph. Kept in one place so
// the homepage Organization JSON-LD (index.html) and every generated article page's publisher
// block point at the same set, consolidating the entity for search and answer engines.
export const ORG_SAMEAS = [
  "https://www.instagram.com/thearchvfc/",
  "https://www.instagram.com/thearchv.ca/",
  "https://www.threads.net/@thearchvfc",
  "https://www.tiktok.com/@thearchvfc",
  "https://www.facebook.com/profile.php?id=61590734246013",
  "https://www.youtube.com/@thearchvca",
  "https://www.youtube.com/channel/UCl6d9aV0mLImkGwvYzunWBg",
  "https://thearchvdispatch.substack.com",
  "https://www.linkedin.com/company/thearchvfc/",
  "https://x.com/thearchvfc",
  "https://apps.apple.com/app/id6786508653",
  "https://flipboard.com/@thearchv",
];
ORG_NODE.sameAs = ORG_SAMEAS;

// Defensive sort: every lane's day-entry array is committed newest-first by convention
// (the daily desk job), but nothing in the type enforces that order. A single
// out-of-order commit would silently scramble lane pages, prev/next nav, the homepage
// day-rail and the article feed all at once. Array.prototype.sort is stable in every
// runtime this build chain touches (Node, evergreen browsers), so entries sharing a
// date keep their existing relative order. Shared by build-lane-pages.mjs,
// build-article-pages.mjs and build-feed.mjs so the three generators can't drift.
export const byDateDesc = (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

// RSS autodiscovery link, shared so every page in this family (and index.html) points feed
// readers and crawlers at the same /feed.xml built by scripts/build-rss.mjs.
export const RSS_LINK = `<link rel="alternate" type="application/rss+xml" title="The ARCHV" href="/feed.xml" />`;

/* The two robots directives this page graph actually uses, named so that adding a directive
   (max-image-preview:large was the last one) is one edit rather than a dozen.

   These are CONSTANTS TO PASS, NOT DEFAULTS. documentShell still refuses to build a head
   without `robots`, and every call site still names which of these it wants. That is the whole
   safety property: a default is inherited silently by whatever page is added next, whereas a
   named constant has to be typed by someone who can see the word "indexable" or "noindex" while
   they type it. Do not turn either of these into a default value in documentShell's signature. */
export const ROBOTS_INDEXABLE = "index,follow,max-image-preview:large";
export const ROBOTS_NOINDEX_FOLLOW = "noindex,follow";

export const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const escAttr = (s = "") => esc(s).replace(/"/g, "&quot;");

// SEO length guards. Applied to RAW strings before esc()/escAttr() so the length
// count reflects what a search engine sees, not the HTML-entity-encoded markup.
//
// clampTitle: joins title segments with " · ", keeping the lead segment always and
// appending each following segment only while the whole stays within `max`. This
// preserves the entity-rich pattern (headline · seoSuffix · The ARCHV) when it
// fits and drops the least-important trailing pieces (brand first) when it does
// not, rather than letting Google truncate the tail.
//
// THE LEAD SEGMENT IS NEVER CUT (2026-08-09). It used to be truncated to `max` with a
// baked ellipsis, which shipped titles like "Manchester United have moved Altay Bayindir
// off the wage…" — a headline visibly broken in the browser tab, in the share preview and
// in every copy of the page a reader saves, to save nothing. A search engine already
// truncates a long title in its own results, at its own width, and it does that whether or
// not we pre-cut it; pre-cutting only destroys the full headline everywhere else. So the
// lead segment now passes through whole, and `max` governs only which optional trailing
// segments get appended. Raised to 65 at the same time so a full headline more often keeps
// its entity suffix.
export function clampTitle(segments, max = 65) {
  const parts = (Array.isArray(segments) ? segments : [segments])
    .map((s) => String(s ?? "").trim())
    .filter(Boolean);
  if (!parts.length) return "";
  const SEP = " · ";
  let title = parts[0];
  for (let i = 1; i < parts.length; i++) {
    const candidate = `${title}${SEP}${parts[i]}`;
    if (candidate.length <= max) title = candidate;
  }
  return title;
}

// answerTitle: the search <title> for a page that exists to answer a question (the Answer Desk
// lanes, the glossary, and any news entry the desk files with one). Founder order 2026-09-11,
// after the nightly GSC reading scored 0 of 10 striking-distance pages: the <title> used to be
// the on-page headline, which on these pages is the QUESTION, so the search result repeated the
// searcher's own question back and kept the answer behind the click. `seoTitle` is the answer
// itself, under 60 characters, and it is SEARCH-ONLY: the <h1>, the FAQPage question, the social
// title and the share text all keep the headline. With no seoTitle the old headline path runs
// unchanged, so every entry filed before this date renders byte-identically. The brand is
// appended only when the whole title still fits in ANSWER_TITLE_MAX; the answer is never cut.
export const ANSWER_TITLE_MAX = 60;
export function answerTitle(seoTitle, fallbackSegments, brand = "The ARCHV") {
  const lead = String(seoTitle ?? "").trim();
  if (!lead) return clampTitle(fallbackSegments);
  return clampTitle([lead, brand], ANSWER_TITLE_MAX);
}

// Build-time flags for the answer-title rule. Warns, never fails: a failed build here would stop
// the day's desk commit from deploying at all, which costs more than a title the desk can fix
// tomorrow. `items` is [{ id, seoTitle }]; returns the ids missing one and the ones over the cap.
export function answerTitleFlags(items) {
  const missing = [];
  const long = [];
  for (const { id, seoTitle } of items) {
    const t = String(seoTitle ?? "").trim();
    if (!t) missing.push(id);
    else if (t.length > ANSWER_TITLE_MAX) long.push(`${id} (${t.length} chars)`);
  }
  return { missing, long };
}

// tests-by-assertion, the convention build-article-pages.mjs uses for its own helpers: a
// regression fails the build at import time rather than shipping a broken <title>.
(function selfTestAnswerTitle() {
  const fallback = ["Who was the last American man to win the US Open?", "answered", "The ARCHV"];
  if (answerTitle("", fallback) !== clampTitle(fallback)) throw new Error("answerTitle: no seoTitle must fall back to the headline path unchanged");
  if (answerTitle("Andy Roddick, 2003: last American man to win US Open", fallback) !== "Andy Roddick, 2003: last American man to win US Open") {
    throw new Error("answerTitle: the brand must be dropped when it would take the title past 60");
  }
  if (answerTitle("FedEx Cup points, explained", fallback) !== "FedEx Cup points, explained · The ARCHV") throw new Error("answerTitle: a short answer must keep the brand");
  const flags = answerTitleFlags([{ id: "a", seoTitle: "" }, { id: "b", seoTitle: "x".repeat(61) }, { id: "c", seoTitle: "fine" }]);
  if (flags.missing.join() !== "a" || flags.long.join() !== "b (61 chars)") throw new Error("answerTitleFlags: wrong buckets");
})();

(function selfTestClampTitle() {
  const longHeadline = "Manchester United have moved Altay Bayindir off the wage bill and into a Championship season";
  const out = clampTitle([longHeadline, "Manchester United transfer news", "The ARCHV"]);
  if (out !== longHeadline) throw new Error(`clampTitle: an oversized lead segment must pass through whole, got ${JSON.stringify(out)}`);
  if (/…/.test(out)) throw new Error("clampTitle: no baked ellipsis may survive in a title");
  const fits = clampTitle(["Ederson is off, for now", "The ARCHV"]);
  if (fits !== "Ederson is off, for now · The ARCHV") throw new Error(`clampTitle: a fitting suffix must be appended, got ${JSON.stringify(fits)}`);
  const drops = clampTitle(["A headline of exactly forty-eight characters here", "Manchester United transfer news", "The ARCHV"]);
  if (drops !== "A headline of exactly forty-eight characters here · The ARCHV") {
    throw new Error(`clampTitle: an over-long middle segment should be dropped and the brand kept, got ${JSON.stringify(drops)}`);
  }
})();

/* ---------- descriptions end on a sentence (search plan G11, 2026-10-04) ----------
   clampDescription() used to cut at a word and append "…", and 143 of 651 built pages shipped a
   description that stopped mid-clause. Google rewrites a snippet like that or shows it broken.
   sentenceDescription() is the one rule both description builders now use:
     1. text at or under `max` passes through unchanged;
     2. otherwise the longest run of WHOLE sentences that fits, from the shared lossless splitter
        (scripts/shared/sentences.mjs, which knows "St. Jude" and "J.J. Spaun" are not sentence ends);
     3. when that run is a fragment under `min` characters, the first sentence of `then` (the
        body, where the caller has one) is appended, but only if the whole of it still fits. The
        body never stands in for the dek: when no dek sentence fits at all, rule 4 applies;
     4. a first sentence that is itself longer than `max` is kept whole up to `overflow`, because a
        complete sentence a little over the cap reads better than a cut one. That is how a page
        still ships over 155: give it a hand-written line (see scripts/check-descriptions.mjs);
     5. only past that does it cut, at the last clause break (comma, semicolon, colon, dash) or
        word, and drops any trailing connective. It never appends an ellipsis.
   Nothing here writes a new word: every description is a run of sentences the page already shows. */
// The house cap. check-descriptions.mjs warns about any built page over it.
export const DESC_MAX = 155;
const CONNECTIVE_TAIL = /\s+(?:and|or|but|the|a|an|of|to|in|on|at|for|with|from|by|as|than|then|so|nor)$/;
export function sentenceDescription(text, max = DESC_MAX, { min = 50, then = "", overflow = Math.round(max * 1.5) } = {}) {
  const str = String(text ?? "").trim().replace(/\s+/g, " ");
  if (str.length <= max) return str;
  const parts = sentences(str).map((x) => x.trim()).filter(Boolean);
  let out = "";
  for (const part of parts) {
    const next = out ? `${out} ${part}` : part;
    if (next.length > max) break;
    out = next;
  }
  if (out.length >= min) return out;
  const tail = sentences(String(then ?? "").trim().replace(/\s+/g, " ")).map((x) => x.trim()).filter(Boolean)[0];
  if (out && tail) {
    const next = `${out} ${tail}`;
    if (next.length <= max) return next;
  }
  if (out) return out;
  if (parts[0] && parts[0].length <= overflow && /[.!?]["'’”)]*$/.test(parts[0])) return parts[0];
  const head = parts[0] || str;
  const window = head.slice(0, max + 1);
  let clause = -1;
  for (const m of window.matchAll(/[,;:](?=\s)|\s[—–](?=\s)/g)) if (m.index <= max) clause = m.index;
  const lastSpace = head.slice(0, max).lastIndexOf(" ");
  let stem = clause > max * 0.6 ? head.slice(0, clause) : lastSpace > 0 ? head.slice(0, lastSpace) : head.slice(0, max);
  for (let prev; prev !== stem; ) {
    prev = stem;
    stem = stem.replace(/[\s,;:—–-]+$/, "").replace(CONNECTIVE_TAIL, "");
  }
  return stem;
}

// clampDescription: the general description builder for every page family except the dated desk
// pages (which call sentenceDescription with their body, in build-article-pages.mjs). Same rule,
// same cap; it was 160 here until 29 Dec 2026.
export function clampDescription(s, max = DESC_MAX) {
  return sentenceDescription(s, max);
}

// tests-by-assertion: a regression fails the build at import time.
(function selfTestSentenceDescription() {
  const fail = (what, got) => { throw new Error(`sentenceDescription self-test (${what}): got ${JSON.stringify(got)}`); };
  const short = "Fernandes the name. Not the only one.";
  if (sentenceDescription(short) !== short) fail("short text passes through", sentenceDescription(short));
  const s1 = "First sentence runs to a sensible length and stops cleanly here.";
  const s2 = "Second sentence also stops cleanly and still fits under the cap.";
  const s3 = "Third sentence would push the whole thing well past one hundred and fifty-five characters.";
  const two = sentenceDescription(`${s1} ${s2} ${s3}`);
  if (two !== `${s1} ${s2}`) fail("ends on the last whole sentence", two);
  const abbrev = sentenceDescription("The playoffs begin at the FedEx St. Jude Championship in Memphis on Thursday 13 August, with the top 70 in the standings and one withdrawal already. Then fifty go on.");
  if (/St\.$/.test(abbrev)) fail("a full stop after St is not a sentence end", abbrev);
  const frag = sentenceDescription(`A right knee injury. ${"Jannik Sinner has withdrawn from the Cincinnati Open ".repeat(3).trim()}.`, 155, { then: "He had won the title in 2025. The draw changes." });
  if (frag !== "A right knee injury. He had won the title in 2025.") fail("a fragment takes the first body sentence when it fits", frag);
  const longOne = `${"Arsenal chased a striker all summer, ".repeat(4)}and settled in the end for the one in the building.`;
  const kept = sentenceDescription(longOne);
  if (kept !== longOne) fail("a first sentence within the overflow is kept whole", kept);
  const huge = `${"word ".repeat(80).trim()}, and more words after the comma to make it long`;
  const cut = sentenceDescription(huge);
  if (/…$/.test(cut) || cut.length > 155 || /\s(?:and|the)$/.test(cut)) fail("an oversized sentence is cut with no ellipsis and no trailing connective", cut);
  const noSwap = sentenceDescription(`${"The Rocket Classic runs from 30 July to 2 August and the Wyndham follows ".repeat(2).trim()}.`, 155, { then: "Two tournaments are left." });
  if (/^Two tournaments/.test(noSwap)) fail("the body never replaces the dek", noSwap);
  for (const t of [two, abbrev, frag, kept, cut, noSwap]) if (/…$/.test(t)) fail("never an ellipsis", t);
})();

/* THE DATE HELPERS ARE PINNED TO UTC, AND THAT IS THE WHOLE POINT.

   `new Date("2026-08-04")` parses as UTC midnight, and `toLocaleDateString` with no `timeZone`
   formats in the runner's own zone. On any machine behind UTC — Toronto is UTC-4 — that midnight
   lands the previous evening and the page prints "3 August 2026" while its own URL, its sitemap
   row, the feed's `date` field and its schema.org datePublished all still say 2026-08-04. The page
   contradicts its own structured data, and because Actions runs in UTC the same commit produces
   different HTML locally and in CI.

   Reading the date at UTC midnight and formatting in UTC fixes both ends. Every generator imports
   these rather than redefining them, so there is one place to be wrong. */
// Only an ISO calendar date has a UTC midnight to pin to. Anything else (a hand-typed eventDate in
// a content file, say) is left to the engine's own parsing and the local zone, exactly as before,
// because forcing UTC on a locally-parsed date would introduce the same off-by-one in the other
// direction for anyone ahead of UTC.
const fmtDate = (iso, opts) => {
  const s = String(iso ?? "");
  try {
    return /^\d{4}-\d{2}-\d{2}/.test(s)
      ? new Date(`${s.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" })
      : new Date(iso).toLocaleDateString("en-GB", opts);
  } catch { return iso; }
};

export const longDate = (iso) => fmtDate(iso, { day: "numeric", month: "long", year: "numeric" });

// "13 Jun 2026" — the infogram footer note and anywhere else the long form is too wide.
export const shortDate = (iso) => fmtDate(iso, { day: "numeric", month: "short", year: "numeric" });

// Every value interpolated into an inline <script> body goes through this. A raw `<` in a data
// string closes the element early and lands the rest of the payload in the document as markup,
// inside the very script the page's CSP hash allows. Expressed once here so a reader can never be
// left wondering whether a given call site's escaping is required or decorative.
export const jsLiteral = (value) => JSON.stringify(value).replace(/</g, "\\u003c");

// lane = URL segment under /desk/, anchor = the homepage section this lane links back to.
// seoSuffix = the entity phrase appended after an article headline in its <title> (search-only,
// never shown on the page). indexTitle = the full <title> for that lane's index page. Visible
// copy (h1, og:/twitter: titles) stays brand-clean; only <title> and meta description use these.
// feedKey is the lane's `section` value in the feed contract (archv-feed/3) and its .json file
// name — THE one place the worldcup↔world-cup split is declared on the script side. Before
// 2026-08-12 that mapping was restated as literals in build-feed.mjs, build-rss.mjs and
// build-day-pages.mjs, each a separate chance to drift. (src/components/dailyDigest.ts still
// carries the bundle-side mirror, same deal as SPORTS vs src/data/sports.ts below.)
export const LANE_META = {
  transfer: {
    label: "Transfer Desk",
    feedKey: "transfer",
    anchor: "#transfer-desk",
    seoSuffix: "Manchester United transfer news",
    indexTitle: "Manchester United Transfer News, Verified Daily · The ARCHV",
    // laneIndexTitle() swaps to this once the lane has gone quiet (gap4-9): "Verified Daily" on a
    // lane with nothing new for weeks is a promise the page is not keeping.
    quietIndexTitle: "Manchester United Transfer News · The ARCHV",
  },
  "world-cup": {
    label: "International Football",
    feedKey: "worldcup",
    anchor: "#world-cup",
    seoSuffix: "World Cup 2026",
    indexTitle: "World Cup 2026 & International Football · The ARCHV",
  },
  leagues: {
    label: "Football Leagues",
    feedKey: "leagues",
    anchor: "#football-leagues",
    seoSuffix: "Football Leagues",
    indexTitle: "Football Leagues: Premier League, Champions League & More · The ARCHV",
  },
};
// section/feed key -> URL lane segment, derived from LANE_META (worldcup -> "world-cup").
export const laneByFeedKey = Object.fromEntries(
  Object.entries(LANE_META).map(([lane, meta]) => [meta.feedKey, lane]),
);
// Canonical article path for a football day entry: /desk/<lane>/<date>/.
export const articlePath = (feedKey, date) => `/desk/${laneByFeedKey[feedKey]}/${date}/`;
// One day entry's path segment under its lane (founder, D-2026-12-03a). "<date>" for every entry
// filed without a slug, which is every football entry and every sport entry from before
// 3 December 2026, so those URLs are unchanged; "<date>/<slug>" for a sport entry filed with one,
// which lets a sport carry several entries on one date at /<sport>/questions/<date>/<slug>/.
// Every generator builds a dated URL or folder through this, never from entry.date alone.
export const entrySeg = (e) => (e && e.slug ? `${e.date}/${e.slug}` : e.date);

// ---------- multi-sport registry (2026-07-22) ----------
// Build-side mirror of src/data/sports.ts. TWO SOURCES OF TRUTH, kept in step by hand: this
// .mjs module is imported directly by the build scripts (they cannot import a .ts at run time
// without bundling), while src/data/sports.ts serves the homepage bundle and the app-facing
// side. The shapes are identical on purpose — change a value in one, change it in the other.
export const SPORTS = [
  { key: "football", label: "Football", shortLabel: "Football", urlBase: "", order: 0, live: true, lanes: ["transfer", "world-cup", "leagues"] },
  { key: "nfl", label: "NFL", shortLabel: "NFL", urlBase: "nfl", order: 1, live: true, lanes: ["questions"] },
  { key: "f1", label: "Formula 1", shortLabel: "F1", urlBase: "f1", order: 2, live: true, lanes: ["questions"] },
  { key: "tennis", label: "Tennis", shortLabel: "Tennis", urlBase: "tennis", order: 3, live: true, lanes: ["questions"] },
  { key: "golf", label: "Golf", shortLabel: "Golf", urlBase: "golf", order: 4, live: true, lanes: ["questions"] },
  { key: "basketball", label: "Basketball", shortLabel: "Basketball", urlBase: "basketball", order: 5, live: true, lanes: ["questions"] },
  { key: "baseball", label: "Baseball", shortLabel: "Baseball", urlBase: "baseball", order: 6, live: true, lanes: ["questions"] },
  { key: "combat", label: "Combat", shortLabel: "Combat", urlBase: "combat", order: 7, live: true, lanes: ["questions"] },
  { key: "hockey", label: "Hockey", shortLabel: "Hockey", urlBase: "hockey", order: 8, live: true, lanes: ["questions"] },
];
export const DEFAULT_SPORT = "football";
// Pass to masthead() / sportNav() on a page that belongs to no one sport (the glossary, the long
// reads, the finals front, the 404), so no tab claims "you are here". A default parameter only
// fills in for undefined, so null reaches sportNav() intact and matches no sport key. Named
// rather than written as a bare null so the call site says what it means (declutter, 2026-09-12).
export const NO_SPORT = null;
export const sportByKey = (key) => SPORTS.find((s) => s.key === key) || SPORTS[0];
// URL root for a sport: "/" for football (it lives at the site root), "/<urlBase>/" otherwise.
// Football's section is /football/ since 3 Dec 2026 (founder: "/" became a landing page across all
// sports). Its urlBase stays "" because the feeds and the app key on it; only the tab moved.
export const sportRoot = (sport) => (sport.urlBase ? `/${sport.urlBase}/` : "/football/");

// Lane metadata for the new sports' single Question Desk lane. Football keeps LANE_META above
// (untouched, so its deskNav output stays byte-identical). One shared definition, mapped to
// every new sport, because an NFL question desk and a Golf question desk read the same way.
export const QUESTION_LANE_META = {
  questions: { label: "Question Desk", seoSuffix: "answered", indexTitleSuffix: "Question Desk" },
};

// Editorial copy per sport, one source for the sport hubs, the sport lane fronts and the search
// index. `about` is what the desk covers, with no cadence and no date in it: it is each page's
// meta, og, twitter and JSON-LD description and the search index's line. It is not printed in the
// page header, which is breadcrumb, h1, then the strips (founder, 2026-11-21: the dated desk lede
// read as stale). `holding` shows only while a desk has no entries.
// British English, house voice, no hype, no em dashes. Football is not here: it keeps its own
// homepage and lane copy.
export const SPORT_DESK_COPY = {
  nfl: {
    about: "The NFL desk answers the biggest question fans are asking.",
    holding: "The NFL desk opens soon.",
  },
  f1: {
    about: "The Formula 1 desk answers the question the paddock and the fans keep coming back to.",
    holding: "The Formula 1 desk opens soon.",
  },
  tennis: {
    about: "The tennis desk answers the question fans are asking about the tour.",
    holding: "The tennis desk opens soon.",
  },
  golf: {
    about: "The golf desk answers the question fans keep asking through the season.",
    holding: "The golf desk opens soon.",
  },
  basketball: {
    about: "The basketball desk answers questions on the NBA and the WNBA, covered equally.",
    holding: "The basketball desk opens soon.",
  },
  baseball: {
    about: "The baseball desk answers the questions fans are asking about Major League Baseball.",
    holding: "The baseball desk opens soon.",
  },
  combat: {
    about: "The combat desk answers the questions fans are asking about boxing and MMA, men's and women's.",
    holding: "The combat desk opens soon.",
  },
  hockey: {
    about: "The hockey desk answers questions on the NHL and the PWHL.",
    holding: "The hockey desk opens soon.",
  },
};

// The rhythm a desk's own copy promises, in days. Only the Transfer Desk states one now (its index
// title says "Verified Daily"); the sport desks print no cadence anywhere.
export const DESK_CADENCE_DAYS = { transfer: 1 };

/* Whether a desk has gone quiet: its newest entry is more than two of its periods before `today`
   (YYYY-MM-DD, Toronto). An empty desk is not quiet, and nor is a desk with no stated rhythm. */
export function deskQuiet(newestDate, cadenceDays, today) {
  if (!newestDate || !cadenceDays || !today) return false;
  const gap = (Date.parse(`${String(today).slice(0, 10)}T00:00:00Z`) - Date.parse(`${String(newestDate).slice(0, 10)}T00:00:00Z`)) / 86400000;
  return gap > 2 * cadenceDays;
}

/* A football lane's <title>: quietIndexTitle once the lane has gone quiet (gap4-9). */
export function laneIndexTitle(laneKey, days, today) {
  const meta = LANE_META[laneKey];
  const newest = days && days.length ? days[0].date : null;
  if (meta.quietIndexTitle && deskQuiet(newest, DESK_CADENCE_DAYS[laneKey], today)) return meta.quietIndexTitle;
  return meta.indexTitle;
}

// Sport-aware lane list: {key,label,href} per lane, in the order the sport declares them.
// Football resolves through LANE_META and keeps /desk/<lane>/; new sports get /<urlBase>/<lane>/.
export function lanesForSport(sportKey) {
  if (sportKey === "football") {
    return Object.entries(LANE_META).map(([key, meta]) => ({ key, label: meta.label, href: `/desk/${key}/` }));
  }
  const sport = sportByKey(sportKey);
  return sport.lanes.map((laneKey) => ({
    key: laneKey,
    label: QUESTION_LANE_META[laneKey]?.label ?? laneKey,
    href: `/${sport.urlBase}/${laneKey}/`,
  }));
}

// The sport tab row (row 2 of the masthead), modelled on deskNav: a link per sport, aria-current
// on the active one, href from urlBase so football emits "/". `home:true` swaps the wrapper class
// for the homepage's fixed-bar variant (src/style.css); the static page family uses the sticky
// variant styled in pageStyles() below. No inline script here — the active-tab scroll-into-view
// lives in a bundled module (src/ui/sportTabs.ts) for the homepage; the static pages rely on
// Football sitting leftmost, which is the regression-critical case.
// The Shop tab (2026-11-24, founder: "add the shop link as a tab"). Always last in the row, never
// aria-current (it leaves the site), gold text so it does not read as a sport. A 16px stroke
// shopping bag in the same drawing style as sportGlyph(); like the sport glyphs it hides on a
// phone (the :not([aria-current]) rule), so the row grows by the word only. index.html carries a
// pasted copy, held in step by scripts/test/sport-icon.test.mjs. No transform, nothing taller
// than the other tabs: the row scrolls sideways (trap 3).
export const SHOP_GLYPH = '<svg class="sportnav__glyph" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5.2 8h13.6l-1.1 12.1a1 1 0 0 1-1 .9H7.3a1 1 0 0 1-1-.9z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/></svg>';
export function shopTab() {
  return `<a class="sportnav__link sportnav__link--shop" href="${SHOP_URL}" data-shop="tab">${SHOP_GLYPH}Shop</a>`;
}

export function sportNav(currentSportKey = DEFAULT_SPORT, { home = false } = {}) {
  const links = [...SPORTS.map((s) => {
    const current = s.key === currentSportKey ? ' aria-current="page"' : "";
    return `<a class="sportnav__link" href="${sportRoot(s)}"${current}>${sportGlyph(s.key)}${esc(s.shortLabel)}</a>`;
  }), shopTab()].join("\n          ");
  const wrapClass = home ? "sportnav-wrap sportnav-wrap--home" : "sportnav-wrap sportnav-wrap--page";
  return `<div class="${wrapClass}">
      <nav class="sportnav" aria-label="Sports">
        <div class="sportnav__row">
          ${links}
        </div>
      </nav>
    </div>`;
}

/* ---------- sport icons (2026-11-21) ----------
   One interactive object per sport. sportIcon(key) is the whole mount: a fixed-size span holding
   the server-rendered SVG poster (which is all a reader gets with no JS or no WebGL2), and the
   one module that turns it live. Assets are committed under public/sport-icons/ and generated by
   scripts/build-sport-icons.mjs; the ?v= is a hash of each file, so a change is never served stale.

   THIS IS THE ONE SELF-HOSTED MODULE THE STATIC PAGE FAMILY SHIPS. It is an external file under
   script-src 'self', so it needs no CSP hash and cspMeta() does not change. Never mount an icon
   inside .sportnav or any horizontal scroller (the module refuses, and trap 3 in CLAUDE.md is
   why); the tab bar gets the static glyphs from sportGlyph() instead. */
const SPORT_ICON_DIR = new URL("../../public/sport-icons/", import.meta.url);
const sportIconVersions = new Map();
function sportIconVersion(file) {
  if (!sportIconVersions.has(file)) {
    sportIconVersions.set(file, createHash("sha256").update(readFileSync(new URL(file, SPORT_ICON_DIR))).digest("hex").slice(0, 10));
  }
  return sportIconVersions.get(file);
}
export function sportIcon(key, { size = 96, modifier = "", script = true, versioned = true } = {}) {
  const alt = SPORT_ICON_ALT[key];
  if (!alt) throw new Error(`sportIcon: no icon for sport "${key}"`);
  const v = (file) => (versioned ? `?v=${sportIconVersion(file)}` : "");
  const cls = modifier ? `sport-icon ${modifier}` : "sport-icon";
  const span = `<span class="${cls}" data-sport-icon="${key}" data-src="/sport-icons/${key}.glb${v(`${key}.glb`)}"><img class="sport-icon__poster" src="/sport-icons/${key}.svg${v(`${key}.svg`)}" width="${size}" height="${size}" alt="${esc(alt)}" decoding="async"></span>`;
  return script ? `${span}<script type="module" src="/sport-icons/icon.js${v("icon.js")}"></script>` : span;
}

/* ---------- card art (phase 2B) ----------
   The one place this page family turns a desk entry into an <img>. Resolution order lives in
   entryArt() in scripts/shared/illustrated.mjs (filed image, then a banked player portrait named
   in the copy, then the club badge, then nothing); this only decides how the tag is written.

   Two rules the call sites used to each own a copy of, now held here. The alt is never empty: a
   card avatar sits inside a link and is content, not chrome, so it always describes what it
   shows. And the rendered box is square and fixed, because these come off two shelves at two
   sizes (320px portraits, 240px head bank) and a card that resized itself per player would make
   the lane front ripple.

   `art` may be passed pre-resolved when the caller has already computed it (the article page
   needs the same object for its OG card); otherwise pass the entry and let it resolve.

   The 600px app-grade heads get srcset from their 128/320px thumbs (scripts/shared/thumbs.mjs,
   2026-10-12), so a 64px circle stops costing ~100 KB. `a.src` itself is untouched: the OG card
   and the iOS feed still read the full file. */
export function cardArt(entry, { className = "lane-card__avatar", size = 64, loading = "lazy", art = undefined } = {}) {
  const a = art === undefined ? entryArt(entry) : art;
  if (!a) return "";
  // A photo draws from its square crop (public/photos/sq/), which has thumbs like the heads do.
  // Its credit is too small to print in a 64px circle; the About page lists every one, linked
  // from the footer's legal line (founder ruling, 21 Nov 2026).
  const t = thumbImgAttrs(a.kind === "photo" ? a.square : a.src, size);
  const set = t.srcset ? ` srcset="${escAttr(t.srcset)}" sizes="${t.sizes}"` : "";
  return `<img class="${className}" src="${escAttr(t.src)}"${set} alt="${escAttr(a.alt)}" loading="${loading}" decoding="async" width="${size}" height="${size}" />`;
}

// Simple desk text nav, on article AND lane pages (SITE-DEPTH-PLAN.md W3.3). Kept as plain
// wrapping text links (not the masthead's button styling) so it stays collision-proof down to
// 320px — verified in the build's interactive check. Now sport-aware: football keeps
// /desk/<lane>/ (byte-identical to before); new sports emit /<urlBase>/<lane>/.
// A sport with a single lane gets no desk nav at all (declutter, 2026-09-12): a one-link row
// reading "Question Desk" pointed at /<sport>/questions/, which is canonical to the sport hub the
// tab row already links, so it was a second route to the same page and 36px above every headline.
export function deskNav(currentLane, sportKey = DEFAULT_SPORT) {
  const lanes = lanesForSport(sportKey);
  if (lanes.length < 2) return "";
  const links = lanes
    .map(({ key, label, href }) => {
      const current = key === currentLane ? ' aria-current="page"' : "";
      return `<a class="desknav__link" href="${href}"${current}>${esc(label)}</a>`;
    })
    .join("\n      ");
  return `<nav class="desknav" aria-label="The desks">
      ${links}
    </nav>`;
}

// Hamburger masthead (founder design, 2026-07-11): a disclosure button revealing a small
// brand-styled dropdown (Follow / Download the app / Shop; the gold slot was "Subscribe to the
// Dispatch" until the Dispatch paused, and the app took it on 2026-10-12, absorbing the old plain
// "App" link so the panel does not list the App Store twice). Shared by lane index and article pages so
// both stay in lockstep with the homepage's version of the same pattern (src/ui/chrome.ts).
// No inline event handlers: the toggle behaviour lives in a plain <script> block wired via
// addEventListener, matching the existing inline-script convention on this page family
// (posthogSnippet(), the share-row script in build-article-pages.mjs).
// masthead(currentSportKey) — brand row (row 1) plus the sport tab row (row 2). The tab row is
// the only change to the football page family and is the diff the football-regression check
// expects. currentSportKey defaults to football so existing football callers (masthead()) get
// the tab row with Football current. The one inline script (the current-tab scroll, added
// 10 Dec 2026, and the menu toggle) is the same on every page, so MASTHEAD_SCRIPT_HASH is one
// constant; cspMeta() takes it from the markup itself, so a change to the script moves the hash
// and every page's CSP with it.
// Pages that belong to no sport pass NO_SPORT (null), which marks no tab current; the default
// only applies when the argument is left out entirely.
export function masthead(currentSportKey = DEFAULT_SPORT) {
  // The margin art (2026-11-21) rides here because every generator already passes its sport key
  // to masthead(). It sits OUTSIDE <header>, which is its own stacking context at z-index 40.
  // No sport (NO_SPORT) and football both draw the pitch. It is paths only, never a <script>.
  // The skip link is the first focusable thing on every page-shell page. It targets id="main",
  // which every builder puts on its <main>; a page without that id breaks the link silently.
  return `<a class="skip" href="#main">Skip to content</a>
  ${marginArt(currentSportKey)}
  <header class="masthead">
    <a class="wordmark" href="/"><img class="wordmark__lockup" src="/brand/archv-horizontal-on-light.svg" width="176" height="32" alt="The ARCHV" /></a>
    <div class="masthead__actions">
      <a class="masthead__search masthead__home" href="/" aria-label="Home">
        <svg class="masthead__search-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2.2 7.4 L8 2.4 L13.8 7.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" /><path d="M3.9 6.3 V13.6 H12.1 V6.3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" /></svg>
        <span class="masthead__search-label">Home</span>
      </a>
      <a class="masthead__search" href="/search/" aria-label="Search the archive">
        <svg class="masthead__search-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="6.8" cy="6.8" r="4.9" fill="none" stroke="currentColor" stroke-width="1.7" /><path d="M10.5 10.5 L14.4 14.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" /></svg>
        <span class="masthead__search-label">Search</span>
      </a>
      <div class="masthead__menu">
      <button type="button" class="masthead__toggle" id="masthead-toggle" aria-expanded="false" aria-controls="masthead-panel" aria-label="Menu">
        <span class="masthead__toggle-bar"></span>
        <span class="masthead__toggle-bar"></span>
        <span class="masthead__toggle-bar"></span>
      </button>
      <nav class="masthead__panel" id="masthead-panel" aria-label="Primary" hidden>
        <a class="masthead__panel-link" href="/about/">About</a>
        <a class="masthead__panel-link" href="/feed.xml">RSS</a>
        <a class="masthead__panel-link" href="https://x.com/thearchvfc" target="_blank" rel="noopener noreferrer">X</a>
        <a class="masthead__panel-link" href="https://www.linkedin.com/company/thearchvfc/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a class="masthead__panel-link" href="https://www.youtube.com/@thearchvca" target="_blank" rel="noopener noreferrer">YouTube</a>
        <a class="masthead__panel-link masthead__panel-link--gold" href="${APP_STORE_URL}">Download app</a>
        <a class="masthead__panel-link" href="${SHOP_URL}" data-shop="masthead">Shop</a>
      </nav>
      </div>
    </div>
  </header>
  <div class="mast-rule" aria-hidden="true"></div>
  ${sportNav(currentSportKey)}
  <script>
    (function () {
      // Bring the current sport tab into view (10 Dec 2026): with nine sports and Shop the row runs
      // past a phone's width, and the static pages had no script to do it. The same arithmetic as
      // src/ui/sportTabs.ts on the Vite pages. Horizontal only: scrollLeft on the row itself,
      // never scrollIntoView, which can move the page vertically (trap 3).
      var row = document.querySelector('.sportnav');
      var tab = row && row.querySelector('.sportnav__link[aria-current="page"]');
      if (tab) {
        var d = tab.getBoundingClientRect().left - row.getBoundingClientRect().left - (row.clientWidth - tab.offsetWidth) / 2;
        if (d > 0) row.scrollLeft += d;
      }
    })();
    (function () {
      var toggle = document.getElementById('masthead-toggle');
      var panel = document.getElementById('masthead-panel');
      if (!toggle || !panel) return;
      function onKeydown(e) { if (e.key === 'Escape') close(true); }
      function onDocClick(e) {
        if (e.target !== toggle && !toggle.contains(e.target) && !panel.contains(e.target)) close(false);
      }
      function open() {
        panel.hidden = false;
        toggle.setAttribute('aria-expanded', 'true');
        document.addEventListener('keydown', onKeydown);
        document.addEventListener('click', onDocClick, true);
      }
      function close(returnFocus) {
        panel.hidden = true;
        toggle.setAttribute('aria-expanded', 'false');
        document.removeEventListener('keydown', onKeydown);
        document.removeEventListener('click', onDocClick, true);
        if (returnFocus) toggle.focus();
      }
      toggle.addEventListener('click', function () {
        if (panel.hidden) open(); else close(false);
      });
    })();
  </script>`;
}

// The footer (founder, 3 Dec 2026): seven links and nothing else. About, RSS, X, LinkedIn,
// YouTube, Download app and Shop, the same seven in the same order as the masthead menu. The taglines, the legal paragraph and every other link came off. FOOTER_LINKS is the
// one list; index.html, football/index.html, build-content.mjs and build-day-pages.mjs carry it
// too (the two .html files as hand copies, checked by scripts/test/footer.test.mjs).
export const FOOTER_LINKS = `<a href="/about/">About</a>
        <a href="/feed.xml">RSS</a>
        <a href="https://x.com/thearchvfc" target="_blank" rel="noopener noreferrer">X</a>
        <a href="https://www.linkedin.com/company/thearchvfc/" target="_blank" rel="noopener noreferrer">LinkedIn</a>
        <a href="https://www.youtube.com/@thearchvca" target="_blank" rel="noopener noreferrer">YouTube</a>
        <a href="${APP_STORE_URL}">Download app</a>
        <a href="${SHOP_URL}" data-shop="footer">Shop</a>`;
export function footer() {
  return `<footer class="footer">
    <div class="wrap">
      <nav class="footer__links" aria-label="Footer">
        ${FOOTER_LINKS}
      </nav>
    </div>
  </footer>`;
}

/* ---------- the app download block (2026-10-12; was the inline email capture) ----------
   From phase 3 until 2026-10-12 this slot held a plain GET form that sent an address to the
   Dispatch's Substack subscribe page. The Dispatch is paused (D-2026-10-06a), so anyone who signed
   up there would have received nothing, and on 12 Oct 2026 the founder approved swapping the form
   for the app download. The block is the homepage appstrip's own wording and button (index.html,
   .appstrip), so the site makes one app ask in one voice wherever it appears.

   It is a heading, one line and a link. No form, no JavaScript and no inline script, so it adds no
   CSP hash and needs no form-action entry: the pages that carry it now pass `forms: []` to
   cspMeta(), which narrows form-action to 'self' alone.

   ONE PER PAGE, AND BEHIND THE CONTENT. Article and Answer Desk pages put it directly under the
   last paragraph; glossary entries put it under the answer. The hand-built /start page cannot
   import a module and carries a copy of the same markup; change one, change both. APP_CTA_STYLES
   goes in the page head through documentShell's `extraHead`. */
export const APP_CTA_ID = "app-cta";
export const appCtaBlock = () => `
      <aside class="appcta" id="${APP_CTA_ID}" aria-labelledby="appcta-title">
        <h2 class="appcta__title" id="appcta-title">The archive, in your pocket</h2>
        <p class="appcta__note">The daily desk, player duels and an archive game a day. Free on the App Store.</p>
        <a class="appcta__go" href="${escAttr(APP_STORE_URL)}">Download the app</a>
      </aside>`;

/* Deliberately quiet, the same hairline box on the sunken grey the email capture used, with the
   accent kept to the one button. White on --accent-ink measures 6.29:1, --ink-soft on the sunken
   step measures 7.92:1. The button is a link styled as one, 44px tall for touch. */
export const APP_CTA_STYLES = `<style>
    .appcta{margin:2rem 0 0;padding:1.4rem 1.5rem;border:1px solid var(--rule);border-radius:.75rem;background:var(--bg-sunken)}
    .appcta__title{margin:0 0 .5rem;color:var(--ink);font-family:"Fraunces",Georgia,serif;font-weight:600;font-size:1.15rem;line-height:1.3}
    .appcta__note{margin:0 0 1rem;font-size:.95rem;line-height:1.55;color:var(--ink-soft)}
    .appcta__go{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:.7rem 1.15rem;font-weight:600;color:#FFFFFF;background:var(--accent-ink);border:1px solid var(--accent-ink);border-radius:.5rem;text-decoration:none}
    .appcta__go:hover{filter:brightness(1.06);color:#FFFFFF;text-decoration:none}
    .appcta__go:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
    @media (max-width:480px){.appcta__go{display:flex;width:100%}}
  </style>`;

// PostHog pageview snippet. The `before_send` hook normalises the captured path towards its
// trailing-slash form so /start and /start/ (and every other directory URL) stop being counted
// as two pages: 2,506 visits landed on /start/ against 477 on /start in the week to 1 August,
// with GitHub Pages 301ing between them the whole time. A canonical tag does not merge
// pageviews; only a rewrite at capture time does. The same rule lives in src/analytics.ts for
// the bundled homepage and inline in each hand-built public/*/index.html — this family ships no
// bundled JS, so the three copies cannot import each other. Change one, change all three.
// This snippet's CSP hash is derived from its own text below (POSTHOG_SCRIPT_HASH), so editing
// it here re-hashes every generated page automatically.
// Global Privacy Control or Do Not Track: the IIFE returns before the stub runs, so PostHog never
// loads (no script, no identifier in storage, no events). The init options are the same list as
// src/analytics.ts and the four public/*/index.html copies: replay, surveys, tours, chat,
// heatmaps, dead clicks, exceptions and web vitals pinned off in code (2026-11-15,
// deps-supply-chain-3, gap8-2, site-frontend-4, privacy-compliance-3).
export function posthogSnippet() {
  return `<script>
    (function () {
      var nav = window.navigator || {};
      if (nav.globalPrivacyControl === true || nav.doNotTrack === '1' || nav.doNotTrack === 'yes' || window.doNotTrack === '1' || nav.msDoNotTrack === '1') return;
      !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once unregister opt_in_capturing opt_out_capturing".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
      function archvPath(v) {
        if (typeof v !== 'string' || v.indexOf('/') < 0) return v;
        return v.replace(/^([^?#]*[^\\/?#])(?=[?#]|$)/, function (m) { return /\\.[a-z0-9]{1,8}$/i.test(m) ? m : m + '/'; });
      }
      posthog.init('${POSTHOG_KEY}',{api_host:'https://us.i.posthog.com',autocapture:false,capture_pageview:true,capture_pageleave:true,persistence:'localStorage',respect_dnt:true,disable_session_recording:true,disable_surveys:true,disable_product_tours:true,disable_conversations:true,capture_heatmaps:false,capture_dead_clicks:false,capture_exceptions:false,capture_performance:false,person_profiles:'identified_only',before_send:function(cr){if(cr&&cr.properties){cr.properties.$current_url=archvPath(cr.properties.$current_url);cr.properties.$pathname=archvPath(cr.properties.$pathname);}return cr;}});
    })();
  </script>`;
}

/* ---------- CSP (2026-07-13 review, finding #9: "only the homepage has a CSP") ----------
   GitHub Pages can't send headers, so a <meta http-equiv="Content-Security-Policy"> tag is
   the ceiling on every page family, same as index.html. Inline scripts are only allowed via
   an exact sha256 hash (never 'unsafe-inline' for script-src), so the hash must always be
   computed from the EXACT text that ends up between <script> and </script> on the page - the
   helpers below compute it by extracting that substring from the already-built markup, the
   same rule scripts/check-csp-hash.mjs enforces for index.html's own inline bootstrap script.
   That makes the hash self-verifying: whatever we hash is provably what's on the page. */

// sha256 CSP token for an inline <script> body (base64, 'sha256-...' form script-src expects).
export function scriptHash(body) {
  return `sha256-${createHash("sha256").update(body, "utf8").digest("base64")}`;
}

// Pull the exact body of the (single) inline <script>...</script> out of an HTML fragment,
// e.g. the string masthead() or posthogSnippet() returns. Throws if there isn't exactly one -
// ambiguous input is a bug here, not something to silently hash the wrong thing for.
export function extractScriptBody(html) {
  const matches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  if (matches.length !== 1) {
    throw new Error(`extractScriptBody: expected exactly 1 inline <script>, found ${matches.length}`);
  }
  return matches[0][1];
}

// masthead() and posthogSnippet() are static (no per-page interpolation), so their hashes are
// constant across every page that includes them - computed once here, reused everywhere.
export const MASTHEAD_SCRIPT_HASH = scriptHash(extractScriptBody(masthead()));
export const POSTHOG_SCRIPT_HASH = scriptHash(extractScriptBody(posthogSnippet()));

// Builds the CSP meta tag for a page in this family. `scripts` is every inline <script>
// body's hash on THAT page (masthead + PostHog are shared; build-article-pages.mjs also
// passes a per-page hash for its share-row script, which embeds that page's own url/title
// and so is NOT identical across pages - verified: it must be computed per page, not once).
// `forms` narrows form-action to a named allowlist. It is opt-in rather than a default because
// form-action has NO fallback to default-src: a page that omits it can post anywhere, which is
// the status quo every page here shipped with. Article and glossary entry pages carried the
// Dispatch email capture until 2026-10-12 and passed its URL here; with the capture replaced by
// the app download block they pass an empty list, which yields `form-action 'self'` alone. Every
// other family stays as it was rather than being silently tightened by a change made for one page.
// Fonts are self-hosted from /fonts/ (2026-10-12), so style-src and font-src name no third
// party. The old `googleFonts` flag is gone; a caller that still passes it is ignored.
// `connect` adds named origins to connect-src (fetch/XHR) for ONE page. Opt-in and empty by default,
// so every other page's policy is byte-identical; /scores/ passes the Supabase storage host.
export function cspMeta({ scripts = [], posthog = false, frame = null, forms = null, connect = [] } = {}) {
  const scriptSrc = ["'self'", ...scripts.map((h) => `'${h}'`)];
  // US PostHog only: the snippet's api_host is us.i.posthog.com, and nothing on the site uses the
  // EU origins (dropped 2026-11-15, deps-supply-chain-3).
  if (posthog) scriptSrc.push("https://us-assets.i.posthog.com");
  const styleSrc = ["'self'", "'unsafe-inline'"]; // inline style="" attrs (e.g. the hidden App Store link)
  const fontSrc = ["'self'"];
  const connectSrc = ["'self'"];
  if (posthog) connectSrc.push("https://us.i.posthog.com", "https://us-assets.i.posthog.com");
  connectSrc.push(...connect);
  const frameSrc = frame ? ["'self'", frame] : ["'none'"];
  const content = [
    `default-src 'self'`,
    `script-src ${scriptSrc.join(" ")}`,
    `style-src ${styleSrc.join(" ")}`,
    `img-src 'self' data:`,
    `font-src ${fontSrc.join(" ")}`,
    `connect-src ${connectSrc.join(" ")}`,
    `base-uri 'self'`,
    `object-src 'none'`,
    `frame-src ${frameSrc.join(" ")}`,
    ...(forms ? [`form-action ${["'self'", ...forms].join(" ")}`] : []),
  ].join("; ");
  return `<meta http-equiv="Content-Security-Policy" content="${content}" />`;
}

/* ---------- documentShell: one head for the whole static page graph (C3, 2026-08-30) ----------
   Before this, twenty hand-written `<!doctype html>` heads across thirteen generators each
   repeated the same twenty-five lines: charset, viewport, title, description, robots, canonical,
   theme-color, the CSP meta, six og: tags, four twitter: tags, the favicon, the RSS link and then
   the JSON-LD. The measure of the cost was that `max-image-preview:large` had to be spelled out
   in twenty files, so adding a directive meant twenty edits and any one of them could be missed.

   THE TWO PARAMETERS WITH NO DEFAULTS ARE `robots` AND `canonical`, AND THAT IS DELIBERATE.
   A defaulted robots value is exactly how a noindex page ships indexable. Two families here are
   noindex on purpose (the legacy day pages, the /football/ redirect) and one page carries no
   canonical at all (the 404). build-day-pages.mjs is the case that would hurt most: its pages
   are `noindex,follow` AND their canonical points at a DIFFERENT family — /desk/<date>/ canonicals
   to /desk/transfer/<date>/ — which is the deliberate cross-canonical demotion recorded in
   thearchv-site/CLAUDE.md under "Per-article pages". Default either of those and the duplicate
   content that fix removed comes straight back, silently, on a build that still goes green. So
   both must be passed on every call, `canonical: null` said out loud when a page has none.
   `ogUrl` is required for the same reason: on a day page it is the page's OWN url while the
   canonical points elsewhere, so it can never be quietly inherited from the canonical.

   THE CSP TAG IS PASSED IN, NEVER BUILT HERE. Per-page inline scripts (the duel share row, the
   archive game's puzzle payload, the article share row) embed that page's own url and title, so
   their hashes differ page to page. cspMeta() must keep being fed the EXACT script bodies the
   page injects, which only the caller knows. verify-csp-pages.mjs is the net under that, not the
   design for it.

   Two head SHAPES live here, and the difference is real rather than cosmetic. The self-contained
   family (article, lane, sport, glossary, standards, duel, guess, author, search, reads, section)
   ships its own PostHog snippet, self-hosted font faces (fontLinks()) and inlined brand CSS. The older content.css
   family (build-content.mjs, build-day-pages.mjs) links /content.css instead and ships none of
   those three. Passing `stylesheet` and turning off `rss`, `posthog`, `fonts` and `styles` gets
   the second shape; nothing is inferred from anything else. */
export function documentShell(opts = {}) {
  const {
    title,
    metaDescription,
    description,
    socialTitle,
    ogType = "website",
    ogImage,
    ogImageSize = true,
    ogImageAlt = null,
    twitterSite = true,
    twitterImage = true,
    csp,
    rss = true,
    stylesheet = null,
    jsonLd = null,
    posthog = true,
    fonts = true,
    styles = true,
    extraHead = [],
    lang = "en-GB",
  } = opts;

  // Required-by-contract. `canonical` and `ogUrl` may legitimately be null, so the test is
  // whether the key was passed at all, not whether the value is truthy.
  for (const key of ["robots", "canonical", "ogUrl"]) {
    if (!(key in opts)) throw new Error(`documentShell: '${key}' is required and has no default - pass it explicitly (null where the page genuinely has none)`);
  }
  const { robots, canonical, ogUrl } = opts;
  if (!robots) throw new Error("documentShell: 'robots' must be a non-empty directive string");
  if (!csp) throw new Error("documentShell: 'csp' must be the cspMeta() tag for THIS page");

  const ld =
    jsonLd == null ? null : typeof jsonLd === "string" ? jsonLd : JSON.stringify(jsonLd).replace(/</g, "\\u003c");

  const lines = [
    `<!doctype html>`,
    `<html lang="${escAttr(lang)}">`,
    `<head>`,
    `  <meta charset="UTF-8" />`,
    `  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />`,
    `  <meta name="apple-itunes-app" content="app-id=6786508653" />`,
    `  <title>${esc(title)}</title>`,
    `  <meta name="description" content="${escAttr(metaDescription)}" />`,
    `  <meta name="robots" content="${escAttr(robots)}" />`,
    ...(canonical ? [`  <link rel="canonical" href="${escAttr(canonical)}" />`] : []),
    `  <meta name="theme-color" content="#F4F1EA" />`,
    `  ${csp}`,
    `  <meta property="og:type" content="${escAttr(ogType)}" />`,
    `  <meta property="og:site_name" content="The ARCHV" />`,
    `  <meta property="og:title" content="${escAttr(socialTitle)}" />`,
    `  <meta property="og:description" content="${escAttr(description)}" />`,
    ...(ogUrl ? [`  <meta property="og:url" content="${escAttr(ogUrl)}" />`] : []),
    `  <meta property="og:image" content="${escAttr(ogImage)}" />`,
    ...(ogImageSize
      ? [`  <meta property="og:image:width" content="1200" />`, `  <meta property="og:image:height" content="630" />`]
      : []),
    ...(ogImageAlt ? [`  <meta property="og:image:alt" content="${escAttr(ogImageAlt)}" />`] : []),
    `  <meta name="twitter:card" content="summary_large_image" />`,
    ...(twitterSite ? [`  <meta name="twitter:site" content="@thearchvfc" />`] : []),
    `  <meta name="twitter:title" content="${escAttr(socialTitle)}" />`,
    `  <meta name="twitter:description" content="${escAttr(description)}" />`,
    ...(twitterImage ? [`  <meta name="twitter:image" content="${escAttr(ogImage)}" />`] : []),
    `  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />`,
    `  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />`,
    `  <link rel="manifest" href="/site.webmanifest" />`,
    ...(stylesheet ? [`  <link rel="stylesheet" href="${escAttr(stylesheet)}" />`] : []),
    ...(rss ? [`  ${RSS_LINK}`] : []),
    ...(ld ? [`  <script type="application/ld+json">${ld}</script>`] : []),
  ];

  // Everything below the JSON-LD is a block separated by one blank line, and a page that ships
  // none of it (the content.css family) gets no trailing blank line at all.
  const blocks = [];
  if (posthog) {
    blocks.push(`  <!-- PostHog: pageview only on this static surface. Same project as the website. -->\n  ${posthogSnippet()}`);
  }
  if (fonts) blocks.push(`  ${fontLinks()}`);
  const styleBlock = [...(styles ? [`  ${pageStyles()}`] : []), ...extraHead.map((s) => `  ${s}`)];
  if (styleBlock.length) blocks.push(styleBlock.join("\n"));
  for (const block of blocks) lines.push("", block);

  lines.push(`</head>`);
  return lines.join("\n");
}

/* ---------- brand webfonts, self-hosted (2026-10-12) ----------
   Until 2026-10-12 every page in this family blocked first paint on a stylesheet from
   fonts.googleapis.com, then fetched the faces from fonts.gstatic.com: two extra origins and a
   render-blocking round trip, for the same two families the front page already serves itself.
   These are the front page's own files (the @fontsource-variable wght builds main.ts imports),
   copied to public/fonts/ so the URLs are stable rather than Vite-hashed. Latin plus latin-ext
   only; unicode-range means the ext file downloads only for a name that needs it (Šeško,
   Szczęsny). The family names stay "Fraunces" and "Inter Tight" so no font-family rule changes.
   public/content.css and the hand-built pages under public/ carry the same faces; change one,
   change them all. Only the body face is preloaded: Anton and Fraunces are found by the parser
   soon enough, and preloading all three would compete with the page's own first bytes. */
const FONT_LATIN =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const FONT_LATIN_EXT =
  "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF";
export const FONT_FACE_CSS = [
  ["Inter Tight", "inter-tight"],
  ["Fraunces", "fraunces"],
]
  .flatMap(([family, stem]) =>
    [
      ["latin", FONT_LATIN],
      ["latin-ext", FONT_LATIN_EXT],
    ].map(
      ([subset, range]) =>
        `@font-face{font-family:'${family}';font-style:normal;font-weight:100 900;font-display:swap;src:url('/fonts/${stem}-${subset}-wght-normal.woff2') format('woff2');unicode-range:${range}}`,
    ),
  )
  .join("\n");

export function fontLinks() {
  return `<link rel="preload" href="/fonts/inter-tight-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin />
  <style>
${FONT_FACE_CSS}
  </style>`;
}

// Shared brand CSS for the self-contained page family (article pages + lane index pages).
// `.desknav` is new (W3.3): a plain wrapping text row, deliberately not styled as buttons, so
// it never collides with the masthead actions or itself at 320px.
export function pageStyles() {
  return `<style>
    :root {
      /* ---------- the white system (phase 2A, 2026-08-09) ----------
         The ground flipped from navy to white and the ink flipped with it, across every page
         family at once, so the article, lane, sport, glossary, standards, duel, guess and
         author pages are the same publication as the front page rather than a dark annex of it.

         MIRRORS the :root block in src/style.css and the smaller one in public/content.css.
         The three files do not import each other. Change one, change all three. */
      --bg: #F4F1EA; --bg-sunken: #EAE6DC;
      --ink: #1E223D;        /* 13.78:1 on the ground, 12.47:1 on sunken */
      --ink-soft: #3C4163;   /*  8.75:1 on the ground,  7.92:1 on sunken */
      /* --ink-muted is the readable-muted TEXT token and the direct successor of
         --cream-faint-text: the prototype's --ink-faint (#7A7F9E) measures 3.48:1 on the ground
         and 3.15:1 on the sunken step, so it fails AA wherever it carries words. #4C5176 is the
         same hue ramp at 6.78:1 / 6.14:1, and it is what every breadcrumb, byline, date,
         desk-nav link, related dek, prev/next label and footer legal line resolves to.
         2026-10-13: the ground moved from white to warm paper and these three text tokens were
         darkened with it (ink-soft was #4A4F73, ink-muted #5F6485, accent-ink #C93A0F). */
      --ink-muted: #4C5176;
      /* Decorative only — bar fills and marks, never text. */
      --ink-faint: #7A7F9E;
      /* --accent is a fill and a rule, never text (#F54F1B is 3.09:1 on the ground).
         --accent-ink is the text/link form at 5.58:1 on the ground / 5.05:1 sunken.
         --on-accent goes on the fill. */
      --accent-fill: #F54F1B; --accent-ink: #B23109; --on-accent: #16192E;
      --rule: #D9D3C5; --rule-soft: #E7E2D6;
      --confirmed: #176A2E; --on-status: #FFFFFF;

      /* ---------- legacy aliases ----------
         Every rule below this block was written against the navy vocabulary. The names stay and
         resolve into the white system, which is the migration seam: one place to read, no rule
         left behind. --gold points at --accent-ink because it was text far more often than it
         was a fill, and white on --accent-ink measures 5.13:1 for the few cases where it is a
         fill. Where the bright orange is wanted, a rule says var(--accent-fill). */
      --navy: var(--bg); --navy-deep: var(--bg-sunken); --navy-soft: var(--bg-sunken);
      --cream: var(--ink); --cream-dim: var(--ink-soft); --cream-faint: var(--rule);
      --cream-faint-text: var(--ink-muted);
      --gold: var(--accent-ink); --gold-soft: var(--rule);
      --maxw: 46rem;

      /* ---------- semantic token layer ---------- */
      --text-primary: var(--ink);
      --text-secondary: var(--ink-soft);
      --text-faint: var(--ink-muted);
      --bg-main: var(--bg);
      --bg-elevated: var(--bg);
      --bg-raised: var(--bg-sunken);
      --border-main: var(--rule);
      --accent: var(--accent-ink);
      --accent-soft: var(--rule);
      /* Elevation. On a white ground the old wide, dark spreads read as a smudge rather than as
         depth, so both steps are tighter and lighter: paper lifting off paper. */
      --shadow-soft: 0 1px 2px rgba(30,34,61,.05), 0 8px 20px -12px rgba(30,34,61,.18);
      --shadow-lift: 0 2px 4px rgba(30,34,61,.06), 0 16px 34px -18px rgba(30,34,61,.26);
      /* Micro-label face. System stack on purpose: the brand type lock is Fraunces + Inter Tight,
         and a third webfont for 10px eyebrows would cost a network round trip for nothing. */
      --font-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      /* Dot-grid field colour: ink at a very low alpha (cream on white was invisible). */
      --dot: rgba(30,34,61,.07);
      /* Anton, the headline face. Self-hosted latin subset, same file the front page loads. */
      --display: 'Anton', 'Inter Tight', system-ui, sans-serif;
    }
    /* Single-look by design: the dark-mode token block mirrors the light one, because a news
       product with two grounds is two designs to maintain. */
    :root[data-theme="dark"], :root[data-theme="light"] { color-scheme: light; }
    @media (prefers-color-scheme: dark) { :root { color-scheme: light; } }
    @font-face {
      font-family: 'Anton'; font-style: normal; font-weight: 400; font-display: swap;
      src: url('/fonts/anton-latin.woff2') format('woff2');
    }
    * { box-sizing: border-box; }
    html { -webkit-text-size-adjust: 100%; }
    body {
      position: relative;
      margin: 0; background: var(--bg-main); color: var(--text-secondary);
      font-family: "Inter Tight", system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif;
      font-size: 18px; line-height: 1.65; -webkit-font-smoothing: antialiased;
      background-image: radial-gradient(60rem 30rem at 50% -10rem, var(--bg-sunken) 0%, rgba(244,241,234,0) 70%);
    }
    /* Dot-grid field (Tier 0). Two offset radial-gradient layers on a 24px lattice, masked so it
       fades out before the content gets dense. Purely decorative, pointer-events off, and it sits
       under everything: the page chrome below is explicitly raised to z-index 1 so the field can
       never intercept a click or paint over text. Hidden from print. */
    body::before {
      content: ""; position: absolute; inset: 0 0 auto; height: 72rem; z-index: 0; pointer-events: none;
      background-image:
        radial-gradient(circle, var(--dot) .6px, transparent 1.1px),
        radial-gradient(circle, var(--dot) .6px, transparent 1.1px);
      background-size: 24px 24px;
      background-position: 0 0, 12px 12px;
      -webkit-mask-image: linear-gradient(to bottom, #000 0%, transparent 88%);
      mask-image: linear-gradient(to bottom, #000 0%, transparent 88%);
    }
    .desknav, main, .footer { position: relative; z-index: 1; }
    /* The masthead needs more than z-index 1. It sits ABOVE the sticky .sportnav-wrap in document
       order, its dropdown panel opens downward through that band, and .sportnav-wrap is z-index 30
       — so with the masthead at 1 the tab bar painted over the panel's first item and swallowed it.
       Live before this pass too: the old four-item menu simply lost "Follow" the same way. Raising
       the masthead above the bar cannot hide the bar in return, because the masthead is static on
       this page family and has scrolled away by the time the bar is pinned to anything. */
    .masthead { position: relative; z-index: 40; }
    @media print { body::before { display: none; } }
    /* ---------- margin art: "Field lines" (founder's pick, 2026-11-21) ----------
       Two fixed, inert, aria-hidden layers, one per side margin, holding a hairline drawing of the
       page's playing surface (scripts/shared/margin-art.mjs). It inks in with scroll and is whole
       before the footer. NO JAVASCRIPT: one registered property on a CSS scroll timeline. A browser
       without scroll timelines, a reader who asked for reduced motion and a page too short to scroll
       all get the finished drawing, still (--margin-ink rests at 1).
       Shown only when the empty margin beside the column is about 140px or more: from 77.5em (1240px)
       beside a 60rem .wrap--wide page, from 63.5em (1016px) beside the 46rem column. The wide value is
       the default, so a browser without :has() never draws under a wide page.
       Trap 3: the layers are fixed, take no pointer, are not scroll containers (contain, not
       overflow) and nothing in them is transformed. z-index 0 keeps them under main, the footer, the
       masthead and the sticky tab bar. The markup carries hidden, so only these rules show it.
       TWO COPIES: this block, and src/style.css. Change one, change the other. */
    @property --margin-ink { syntax: "<number>"; inherits: true; initial-value: 1; }
    @keyframes margin-ink { from { --margin-ink: 0; } 92%, to { --margin-ink: 1; } }
    .margin-art {
      display: none; position: fixed; top: 11rem; bottom: 1.5rem; z-index: 0;
      width: calc((100vw - var(--margin-col, 60rem)) / 2 - 1.75rem);
      pointer-events: none; contain: layout paint;
      --margin-ink: 1; --margin-accent: var(--accent-fill);
    }
    @media (min-width: 77.5em) { .margin-art { display: block; } }
    @media (min-width: 63.5em) { body:not(:has(.wrap--wide)) .margin-art { display: block; --margin-col: 46rem; } }
    /* margin-art:ink (this part is identical in src/style.css and pageStyles(); a test compares them) */
    .margin-art--l { left: 0; }
    .margin-art--r { right: 0; }
    .margin-art svg { display: block; width: 100%; height: 100%; }
    .margin-art .ln {
      fill: none; stroke: var(--ink-faint); stroke-width: 1.5; stroke-dasharray: 1 2;
      stroke-dashoffset: clamp(0, calc(1 - (var(--margin-ink) - var(--a, 0)) / var(--w, 1)), 1);
    }
    .margin-art .ln-s { stroke: var(--rule); }
    .margin-art .ln-b { stroke-width: 2.25; }
    .margin-art .ln-t { stroke-width: 15; }
    .margin-art .dot { fill: var(--ink-faint); opacity: clamp(0, calc((var(--margin-ink) - var(--a, 0)) / 0.04), 1); }
    .margin-art .dot-a { fill: var(--margin-accent); }
    @supports (animation-timeline: scroll()) {
      .margin-art { animation: margin-ink linear both; animation-timeline: scroll(root block); }
    }
    @media (prefers-reduced-motion: reduce) { .margin-art { animation: none; } }
    .reduced-motion .margin-art { animation: none; }
    @media print { .margin-art { display: none !important; } }
    /* margin-art:end */
    a { color: var(--gold); text-decoration: none; }
    a:hover { text-decoration: underline; }
    a:focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; }
    /* Skip link: off-screen until a keyboard user tabs onto it. Mirrors .skip in src/style.css. */
    .skip { position: fixed; top: -100px; left: 1rem; z-index: 200; background: var(--ink); color: var(--bg); padding: .6rem 1rem; border-radius: 2px; }
    .skip:focus { top: 1rem; text-decoration: none; }
    img { max-width: 100%; height: auto; display: block; }
    .wrap { max-width: var(--maxw); margin: 0 auto; padding: 0 1.25rem; }
    .wrap--wide { max-width: 60rem; }

    .masthead { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .6rem .9rem; max-width: 72rem; margin: 0 auto; padding: 1.1rem 1.25rem; }
    .wordmark { display: inline-flex; align-items: center; gap: .5rem; color: var(--cream); font-weight: 700; letter-spacing: .02em; flex-shrink: 0; white-space: nowrap; }
    /* The horizontal lockup (identity of 29 Nov 2026), an SVG file sized by height. 32px keeps the
       masthead row the height it was with the 34px badge. MIRROR of .wordmark__lockup in
       public/content.css; the front page sets its own size in src/style.css. */
    .wordmark img.wordmark__lockup { width: auto; height: 32px; max-width: none; }
    /* Below 360px the 32px lockup pushes search and menu to a second row; 26px keeps one row. */
    @media (max-width: 359px) { .wordmark img.wordmark__lockup { height: 26px; } }
    /* The accent hairline under the masthead: the front page's one bar of colour, repeated here
       so a reader landing on an article sees the same publication. */
    .mast-rule { height: 3px; background: var(--accent-fill); max-width: 72rem; margin: 0 auto; }
    .btn { display: inline-block; padding: .5rem .9rem; border-radius: .5rem; font-size: .85rem; font-weight: 600; white-space: nowrap; }
    .btn--ghost { border: 1px solid var(--gold-soft); color: var(--cream); }
    .btn--gold { background: var(--gold); color: #FFFFFF; }  /* 6.29:1 on --accent-ink */

    /* masthead search + hamburger. The search link is a visible destination beside the menu
       rather than an item inside it (phase 3). MIRROR of the same rules in src/style.css and in
       public/content.css; none of the three imports another. Change one, change all three. */
    .masthead__actions { display: flex; align-items: center; gap: .5rem; flex-shrink: 0; }
    .masthead__search {
      display: inline-flex; align-items: center; gap: .4rem; height: 42px; padding: 0 .75rem;
      border: 1px solid var(--gold-soft); border-radius: .4rem; color: var(--cream);
      font-size: .8rem; font-weight: 600; letter-spacing: .04em; white-space: nowrap;
    }
    .masthead__search:hover { border-color: var(--cream); color: var(--accent-ink); text-decoration: none; }
    .masthead__search:focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; }
    .masthead__search-icon { flex: 0 0 auto; display: block; }
    @media (max-width: 420px) {
      .masthead__search-label { display: none; }
      .masthead__search { width: 42px; padding: 0; justify-content: center; }
    }
    .masthead__menu { position: relative; flex-shrink: 0; }
    .masthead__toggle {
      display: inline-flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 5px; width: 42px; height: 42px; padding: 0; border: 1px solid var(--gold-soft);
      border-radius: .4rem; background: transparent; cursor: pointer;
    }
    .masthead__toggle:hover { border-color: var(--cream); }
    .masthead__toggle:focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; }
    .masthead__toggle-bar { display: block; width: 18px; height: 2px; background: var(--cream); }
    .masthead__panel {
      position: absolute; top: calc(100% + .5rem); right: 0; z-index: 20; min-width: 13.5rem;
      max-width: calc(100vw - 2.5rem);
      background: var(--navy-deep); border: 1px solid var(--cream-faint); border-radius: .5rem;
      padding: .35rem; display: flex; flex-direction: column; gap: .1rem;
      box-shadow: var(--shadow-lift);
      /* The panel lists thirteen internal destinations since 2026-10-13: on a short phone it scrolls
         inside itself (a vertical scroller, nothing sideways) rather than running off the screen. */
      max-height: calc(100vh - 7rem); max-height: calc(100svh - 7rem); overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain;
    }
    .masthead__panel[hidden] { display: none; }
    .masthead__panel-link {
      display: block; padding: .65em .8em; border-radius: .35rem; font-size: .85rem; font-weight: 600;
      color: var(--cream);
    }
    .masthead__panel-link:hover, .masthead__panel-link:focus-visible { background: rgba(30, 34, 61, .06); color: var(--accent-ink); text-decoration: none; }
    .masthead__panel-link--gold { color: var(--gold); }
    /* Hairline between the internal destinations and the outbound ones (2026-08-09). Decorative,
       so it keeps --cream-faint rather than the text token. Mirrors the same rule in
       src/style.css and public/content.css; none of the three imports another. */
    .masthead__panel-sep { display: block; height: 1px; margin: .3rem .55rem; background: var(--cream-faint); }

    /* three-desk text nav (W3.3): plain, wrapping, never collides at 320px. Each link is a 44px
       tap target (declutter, 2026-09-12): the height comes from the link itself as an inline-flex
       box, so the row gap drops to zero and the bottom padding shrinks to keep the row about the
       height it was, rather than adding space between the wrapped lines. */
    .desknav { max-width: 72rem; margin: 0 auto; padding: 0 1.25rem .35rem; display: flex; flex-wrap: wrap; gap: 0 1rem; font-size: .8rem; letter-spacing: .04em; text-transform: uppercase; }
    .desknav__link { display: inline-flex; align-items: center; min-height: 44px; color: var(--cream-faint-text); }
    .desknav__link:hover { color: var(--gold); }
    .desknav__link[aria-current="page"] { color: var(--gold); }

    /* ---------- sport tab bar (multi-sport, 2026-07-22) ----------
       Styles the static page family (article / lane / sport section pages). MIRROR of the homepage
       rules in src/style.css (.sportnav*): keep the two in step, neither file imports the other.
       Register matches .desknav__link (uppercase, .8rem, .04em) but cream at rest for a touch more
       presence, gold on hover and when current, a 2px gold underline on the active tab. Sticky at
       the top of the page family; horizontally scrollable with an edge fade once it overflows. */
    .sportnav-wrap { position: sticky; top: 0; z-index: 30; background: var(--bg-elevated); border-bottom: 1px solid var(--accent-soft); }
    /* overflow-y: hidden mirrors .sportnav in src/style.css: setting overflow-x to auto makes the used
       value of overflow-y auto too, and a horizontal scroller that owns a vertical gesture is what
       broke homepage scrolling on 2026-08-04 (trap 3 in CLAUDE.md). This family measured clean; the
       guard keeps it that way. */
    /* scroll-padding-inline matches the row's own 1.25rem side padding. Without it the start-aligned
       snap pulls the row 20px right on load, so Football loses its gutter under the edge fade on every
       page whose current tab sits near the start (10 Dec 2026). The Vite pages get the same from
       .sportnav-wrap--home .sportnav in src/style.css. */
    .sportnav { overflow-x: auto; overflow-y: hidden; -webkit-overflow-scrolling: touch; scrollbar-width: none; scroll-snap-type: x proximity; scroll-padding-inline: 1.25rem; }
    .sportnav::-webkit-scrollbar { display: none; }
    .sportnav__row { display: flex; gap: 1.4rem; align-items: center; max-width: 72rem; margin: 0 auto; padding: .7rem 1.25rem; width: max-content; min-width: 100%; justify-content: center; }
    .sportnav__link { flex: 0 0 auto; scroll-snap-align: start; color: var(--cream-dim); font-size: .8rem; letter-spacing: .04em; text-transform: uppercase; white-space: nowrap; padding: .2rem 0; border-bottom: 2px solid transparent; }
    /* Tab glyph: a 16px static drawing in the link's own colour. The link's line box is taller
       than 16px, so the tab bar keeps its height. Never a canvas in here (see sportIcon above). */
    .sportnav__link { display: inline-flex; align-items: center; gap: .4rem; }
    .sportnav__glyph { flex: 0 0 auto; width: 16px; height: 16px; }
    .sportnav__link:hover { color: var(--gold); text-decoration: none; }
    .sportnav__link[aria-current="page"] { color: var(--gold); border-bottom-color: var(--gold); }
    /* The Shop tab (shopTab() above): gold text at rest, never an underline, so it reads as the
       way out to the store and not as a current sport. Mirrored in src/style.css. */
    .sportnav__link--shop { color: var(--gold); }
    /* Nine sports and Shop (10 Dec 2026): a tighter gap between 641 and 1023px, so the whole row
       still fits from about 900px (measured 15px over at 860px). Below that it scrolls, and the masthead script brings the
       current tab into view. */
    @media (min-width: 641px) and (max-width: 1023px) { .sportnav__row { gap: 1rem; } }
    /* On a phone only the current tab shows its glyph, and the gap gives back the 22px that glyph
       costs. Six glyphs made the row 134px wider, which pushed the current tab off the screen on
       /golf/ and /basketball/. With nine sports the row runs past a phone's width whatever we do,
       so the masthead's inline script now scrolls the current tab into view (10 Dec 2026). */
    @media (max-width: 640px) {
      .sportnav__row { justify-content: flex-start; gap: .8rem; }
      .sportnav__link:not([aria-current]) .sportnav__glyph { display: none; }
    }
    /* Edge-fade on the horizontal scroller (Tier 0). Replaces the old right-only gradient
       ::after, which only existed under 640px and only faded one side, so a left-scrolled tab bar
       cut off hard. A two-sided mask is symmetric, needs no extra element, and moves with the
       scroll for free. :focus-within drops the mask so a keyboard user tabbing to the first or
       last tab never sees the focused control faded out. */
    .sportnav {
      -webkit-mask-image: linear-gradient(to right, transparent, #000 22px, #000 calc(100% - 22px), transparent);
      mask-image: linear-gradient(to right, transparent, #000 22px, #000 calc(100% - 22px), transparent);
    }
    .sportnav:focus-within { -webkit-mask-image: none; mask-image: none; }

    /* sport section header + Question Desk empty-state holding block (multi-sport, 2026-07-22).
       Shared by the sport section pages (build-sport-pages.mjs) and the new-sport lane fronts
       (build-lane-pages.mjs). */
    .sport-head { padding: 2.2rem 0 1rem; }
    /* The h1 sits in a flex row so a sport icon (about 96px) can sit beside it later without
       restructuring. Nothing else goes in the row; the header is breadcrumb, title row, strips. */
    .sport-head__title { display: flex; align-items: center; gap: 1rem; margin: 0 0 1.4rem; }
    .sport-head__title h1 { margin: 0; min-width: 0; }
    /* Sport icon. MIRROR of .sport-icon* in src/style.css (the homepage's football). The span is
       a fixed square, so the poster holds the space and nothing shifts when the canvas arrives.
       touch-action: pan-y pinch-zoom hands every vertical pan and every pinch to the browser: a thumb that lands on the icon
       and swipes up scrolls the page (trap 3). The change from poster to canvas is opacity only,
       and nothing here is transformed at rest. */
    .sport-icon { position: relative; display: block; flex: 0 0 auto; width: 96px; height: 96px; -webkit-user-select: none; user-select: none; }
    .sport-icon__poster, .sport-icon__canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
    .sport-icon__canvas { opacity: 0; transition: opacity .35s ease; touch-action: pan-y pinch-zoom; cursor: grab; -webkit-tap-highlight-color: transparent; }
    /* The poster stays solid underneath until the canvas has finished fading in, then goes. */
    .sport-icon__poster { transition: opacity 0s .4s; }
    .sport-icon.is-live .sport-icon__canvas { opacity: 1; }
    .sport-icon.is-live .sport-icon__poster { opacity: 0; }
    .sport-icon.is-dragging .sport-icon__canvas { cursor: grabbing; }
    @media (max-width: 640px) { .sport-icon { width: 72px; height: 72px; } }
    @media (prefers-reduced-motion: reduce) { .sport-icon__canvas, .sport-icon__poster { transition: none; } }
    .reduced-motion .sport-icon__canvas, .reduced-motion .sport-icon__poster { transition: none; }
    .sport-holding { margin: 1.4rem 0 0; padding: 1.4rem 1.5rem; border: 1px solid var(--cream-faint); border-radius: .75rem; background: var(--bg-sunken); }
    .sport-holding p { margin: 0; color: var(--cream-dim); font-size: 1rem; }

    .share { display: flex; flex-wrap: wrap; gap: .6rem; margin: 0 0 1.75rem; }
    /* 44px tap targets (declutter, 2026-09-12). display is set here, BEFORE .share [hidden] below,
       and at the same specificity, so the hidden native-share button stays hidden until the
       script un-hides it. Do not move the display into .share button.btn: that selector outranks
       [hidden] and would show a Share button on browsers with no navigator.share. */
    .share .btn { display: inline-flex; align-items: center; min-height: 44px; font-size: .78rem; padding: .4rem .8rem; cursor: pointer; background: none; font-family: inherit; line-height: inherit; }
    .share button.btn { appearance: none; -webkit-appearance: none; }
    .share .btn:hover { border-color: var(--gold); text-decoration: none; }
    .share [hidden] { display: none; }

    .article { padding: 2rem 0 1rem; }
    /* Breadcrumb, eyebrow and byline lines went from 12.5-13.6px to 14px (.875rem) in the
       2026-09-12 declutter. Colours unchanged: --ink-muted (via --cream-faint-text) and
       --accent-ink (via --gold) are the text tokens; --ink-faint is never text. */
    .breadcrumb { font-size: .875rem; letter-spacing: .04em; color: var(--cream-faint-text); text-transform: uppercase; margin: 0 0 1rem; }
    .breadcrumb a { color: var(--cream-faint-text); }
    .article__eyebrow { color: var(--gold); font-size: .875rem; letter-spacing: .16em; text-transform: uppercase; margin: 0 0 .6rem; }
    h1 { color: var(--ink); font-family: var(--display); font-weight: 400; text-transform: uppercase; font-size: clamp(2rem, 5vw, 2.9rem); line-height: 1.02; letter-spacing: .01em; margin: 0 0 .5rem; }
    /* Under 400px the clamp floor (32px) set an 88-character headline in five lines of Anton.
       28px takes a line off most of them. Body text size and line height are untouched. */
    @media (max-width: 399px) { h1 { font-size: 1.75rem; } }
    /* named byline, sitting between the headline and the date. Deliberately quiet: same
       register as .article__meta below, with the author's name a touch brighter so the link
       reads as a link without becoming the loudest thing under the headline. */
    .article__byline { color: var(--cream-faint-text); font-size: .875rem; margin: 0 0 .25rem; }
    .article__byline a { color: var(--cream-dim); text-decoration: underline; text-underline-offset: 3px; }
    .article__byline a:hover { color: var(--gold); }
    .article__disclosure { color: var(--cream-faint-text); font-size: .8rem; margin: 0 0 .25rem; }
    .article__meta { color: var(--cream-faint-text); font-size: .9rem; margin: 0 0 1.5rem; }
    .article__fig { margin: 1.5rem 0 2rem; }
    .article__fig img { border-radius: 50%; width: 96px; height: 96px; object-fit: cover; border: 1px solid var(--rule); box-shadow: 0 0 0 4px var(--bg); }
    /* The credit under a Commons photograph (founder ruling, 21 Nov 2026). Muted text token, links
       underlined so they are not told apart by colour alone. */
    .article__credit { margin-top: .5rem; font-size: .75rem; line-height: 1.4; color: var(--ink-muted); }
    .article__credit a { color: var(--ink-muted); text-decoration: underline; text-underline-offset: 2px; }
    .article__body p { margin: 1rem 0; }
    /* In-body links carry an underline, so a link is not told apart by colour alone. */
    .article__body a { text-decoration: underline; text-underline-offset: 3px; }
    .article__body strong { color: var(--cream); }
    /* Long-read light markdown (src/lib/longreadMd.ts, 2026-09-11): the Dispatch issues copied
       onto /reads/ carry headings, quotes, dividers and lists. Scoped to UNCLASSED children of the
       body so a classed heading placed there keeps its own rule. Accent-fill is a bar here, never
       text, per the token rules. */
    .article__body > h2:not([class]), .article__body > h3:not([class]) { color: var(--ink); font-family: "Fraunces", Georgia, serif; font-weight: 500; line-height: 1.3; margin: 2rem 0 .5rem; }
    .article__body > h2:not([class]) { font-size: clamp(1.25rem, 2.8vw, 1.5rem); }
    .article__body > h3:not([class]) { font-size: 1.15rem; }
    .article__body > blockquote:not([class]) { margin: 1.4rem 0; padding: .1rem 0 .1rem 1.1rem; border-left: 3px solid var(--accent-fill); color: var(--ink-soft); }
    .article__body > hr:not([class]) { border: 0; border-top: 1px solid var(--rule); margin: 2rem 0; }
    .article__body > ul:not([class]) { margin: 1rem 0; padding-left: 1.25rem; }
    .article__body > ul:not([class]) li { margin: .35rem 0; }
    /* The Answer Desk's visible question H2 (.answer__q) was removed in the 2026-09-12 declutter:
       the h1 already asks the question word for word, and the FAQPage JSON-LD names the same
       string, so the page still visibly asks exactly the question its schema claims. */
    /* The closing "Sources: ..." paragraph. Its named outlets are links now (see SOURCE_LINKS in
       scripts/build-article-pages.mjs), and the default gold anchor colour would turn the whole
       paragraph into a gold rash, so the links take the quieter underlined treatment
       .article__byline a already uses and save gold for the hover. */
    .article__sources { font-size: .92rem; color: var(--cream-dim); }
    .article__sources a { color: var(--cream); text-decoration: underline; text-underline-offset: 3px; }
    .article__sources a:hover { color: var(--gold); }
    /* The long-read pages still carry this box. Article and Answer Desk pages dropped it on
       2026-09-12 because the footer's legal line says the same thing word for word. */
    .article__rights { margin: 2rem 0; padding: 1.1rem 1.25rem; border: 1px solid var(--cream-faint); border-radius: .6rem; font-size: .85rem; color: var(--cream-faint-text); }

    .related { margin: 2.5rem 0 1rem; }
    .related h2 { color: var(--ink); font-family: var(--display); font-weight: 400; text-transform: uppercase; letter-spacing: .03em; font-size: 1.5rem; margin: 0 0 .6rem; padding-top: 1.4rem; border-top: 1px solid var(--cream-faint); }
    .related ul { list-style: none; padding: 0; margin: 0; }
    .related li { margin: .5rem 0; }
    .related__all { display: inline-block; margin-top: 1.1rem; font-size: .9rem; }

    /* "More from the lane" on article and Answer Desk pages, as three one-line links (declutter,
       2026-09-12). It was three whole cards with an avatar and a dek, 1,022px on a phone, followed
       by a prev/next row, a Home row and the read ladder; this block is all that remains of them.
       The date kicker runs inline ahead of the headline, so each entry is one link and one run of
       text, and the row padding makes every link a 44px target. */
    .more-list li { margin: 0; border-top: 1px solid var(--rule-soft); }
    .more-list li:first-child { border-top: 0; }
    .more-link { display: block; padding: .7rem 0; color: var(--cream); font-family: "Fraunces", Georgia, serif; font-size: 1.05rem; line-height: 1.35; }
    .more-link:hover { color: var(--gold); }
    .more-link__kicker { margin-right: .5rem; font-family: var(--font-mono); font-size: .8rem; font-weight: 500; letter-spacing: .1em; text-transform: uppercase; color: var(--gold); }

    /* lane index page: full-width whole-card list */
    .lane { padding: 1.5rem 0 1rem; }
    .lane h1 { margin-bottom: 1.1rem; }
    .lane__lede { margin-bottom: 2.4rem; }
    .lane__eyebrow { color: var(--gold); font-size: .875rem; letter-spacing: .16em; text-transform: uppercase; margin: 0 0 .6rem; }
    .lane__lede { color: var(--cream-dim); font-size: 1.05rem; max-width: 42rem; margin: 0 0 2rem; }
    .lane-list { list-style: none; padding: 0; margin: 0; display: grid; gap: 1rem; }
    .lane-card { display: flex; gap: 1.1rem; align-items: flex-start; padding: 1.4rem 1.5rem; border: 1px solid var(--cream-faint); border-radius: .75rem;
      background: var(--bg-raised); color: inherit; transition: border-color .2s ease, transform .2s ease; }
    .lane-card:hover { border-color: var(--gold-soft); text-decoration: none; transform: translateY(-2px); }
    .lane-card:focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; }
    .lane-card__avatar { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; flex: 0 0 auto; border: 1px solid var(--rule); box-shadow: 0 0 0 4px var(--bg); }
    .lane-card__body { min-width: 0; }
    .lane-card__kicker { display: block; font-size: .74rem; letter-spacing: .12em; text-transform: uppercase; color: var(--gold); margin-bottom: .4rem; }
    /* display:block is load-bearing, not tidiness. These are <span>s inside a whole-card <a>, and
       an inline span silently drops the vertical margin below it: the dek used to run on from the
       end of the headline whenever the headline did not fill its last line (live bug, fixed
       2026-08-04 on the old .more-card, which shared this markup until 2026-09-12). */
    .lane-card__headline { display: block; color: var(--cream); font-family: "Fraunces", Georgia, serif; font-weight: 600; font-size: clamp(1.15rem, 2.2vw, 1.4rem); line-height: 1.24; margin: 0 0 .75rem; }
    .lane-card__dek { display: block; font-size: .9rem; color: var(--cream-dim); margin: 0; }
    /* A lane card that is not a link. The Legends front (scripts/build-section-pages.mjs) lists
       profiles that have no page of their own, so those cards must not lift or glow on hover and
       imply something to click. */
    .lane-card--static:hover { border-color: var(--cream-faint); transform: none; box-shadow: var(--shadow-soft); }
    /* Headline-only cards: the 404's route-back list. Without a kicker or a dek to fill them the
       full-size card runs to 130px a row, and nine of those is a page of scrolling to find the
       front page. */
    .lane-card--compact { padding: .85rem 1.2rem; }
    .lane-card--compact .lane-card__headline { font-size: 1.1rem; margin: 0; }

    /* Lane fronts past the newest ten (declutter, 2026-09-12). /desk/transfer/ had grown to 84
       full cards, 33 screens on a phone, with no pagination. The newest ten keep the card; the
       rest are a date and a headline per row, on the same page, so no URL is added or lost. */
    .lane-older { margin: 2.6rem 0 0; }
    .lane-older__title { color: var(--ink); font-family: var(--display); font-weight: 400; text-transform: uppercase; letter-spacing: .03em; font-size: 1.35rem; margin: 0 0 .5rem; padding-top: 1.4rem; border-top: 1px solid var(--cream-faint); }
    .lane-older__list { list-style: none; padding: 0; margin: 0; }
    .lane-older__list li { border-top: 1px solid var(--rule-soft); }
    .lane-older__list li:first-child { border-top: 0; }
    .lane-older__link { display: flex; flex-wrap: wrap; align-items: baseline; gap: .15rem 1rem; min-height: 44px; padding: .65rem 0; color: var(--cream); }
    .lane-older__link:hover { color: var(--gold); text-decoration: none; }
    .lane-older__date { flex: 0 0 11rem; font-family: var(--font-mono); font-size: .875rem; letter-spacing: .06em; color: var(--cream-faint-text); }
    .lane-older__headline { flex: 1 1 20rem; min-width: 0; font-family: "Fraunces", Georgia, serif; font-size: 1.02rem; line-height: 1.35; }

    /* Glossary entry: one "next term" link under the capture (declutter, 2026-09-12). */
    .glossary__next { margin: 1.6rem 0 0; }
    .glossary__next a { display: inline-flex; align-items: center; min-height: 44px; font-weight: 600; }

    /* "From the glossary" strip on lane index pages: a compact row of the lane's key terms,
       sitting above the footer. Inherits the enclosing main's width; no button styling. */
    .lane-glossary { margin: 2.75rem 0 0; padding-top: 1.6rem; border-top: 1px solid var(--cream-faint); }
    .lane-glossary__title { color: var(--cream); font-family: "Fraunces", Georgia, serif; font-weight: 600; font-size: 1.1rem; margin: 0 0 .75rem; }
    .lane-glossary__list { list-style: none; padding: 0; margin: 0 0 .85rem; display: flex; flex-wrap: wrap; gap: .5rem .9rem; font-size: .95rem; }
    .lane-glossary__list a { color: var(--gold); }
    .lane-glossary__all { font-size: .82rem; letter-spacing: .04em; text-transform: uppercase; color: var(--cream-faint-text); }
    .lane-glossary__all:hover { color: var(--gold); }

    .footer { margin-top: 3rem; border-top: 1px solid var(--cream-faint); background: var(--navy-deep); }
    .footer .wrap { max-width: 72rem; padding-top: 2rem; padding-bottom: 2.5rem; }
    /* 44px tap targets on the footer links (declutter, 2026-09-12). The row gap goes to zero
       because each link now carries its own height. */
    .footer__links { display: flex; flex-wrap: wrap; gap: 0 1.5rem; font-size: .9rem; margin: 0 0 1rem; }
    .footer__links a { display: inline-flex; align-items: center; min-height: 44px; }
    .footer__tag { color: var(--cream); margin: .5rem 0; }
    .footer__legal { color: var(--cream-faint-text); font-size: .74rem; line-height: 1.5; max-width: 60rem; }
    ${COMP_LOGO_CSS}
    ${TEAM_CREST_CSS}

    /* glossary (UNIT 1) + standards (UNIT 2, now the /about/ page): evergreen static surfaces */
    .glossary { padding: 1.5rem 0 1rem; }
    .glossary .lane__lede { margin-bottom: 2.4rem; }
    .glossary__q { color: var(--cream); font-family: "Fraunces", Georgia, serif; font-weight: 500; font-size: 1.2rem; line-height: 1.3; margin: 1.6rem 0 .5rem; }
    .glossary__answer { font-size: 1.15rem; color: var(--cream); margin: 0 0 1.6rem; }
    .glossary__list { list-style: none; padding: 0; margin: 0; display: grid; gap: 1rem; }
    .glossary-card { display: block; padding: 1.3rem 1.5rem; border: 1px solid var(--cream-faint); border-radius: .75rem; color: inherit;
      background: var(--bg-raised); transition: border-color .2s ease, transform .2s ease; }
    .glossary-card:hover { border-color: var(--gold-soft); text-decoration: none; transform: translateY(-2px); }
    .glossary-card:focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; }
    .glossary-card__term { display: block; color: var(--cream); font-family: "Fraunces", Georgia, serif; font-weight: 600; font-size: 1.25rem; line-height: 1.24; margin: 0 0 .4rem; }
    .glossary-card__one { display: block; color: var(--cream-dim); font-size: .95rem; }

    .standards { padding: 1.5rem 0 1rem; }
    .standards .lead { font-size: 1.15rem; color: var(--cream); margin: 0 0 1.8rem; }
    .standards h2 { color: var(--ink); font-family: var(--display); font-weight: 400; text-transform: uppercase; letter-spacing: .03em; font-size: 1.35rem; line-height: 1.2; margin: 2rem 0 .5rem; }
    .standards p { margin: 0 0 1rem; }

    /* ============================================================
       Tier 0 pass (2026-08-04). Everything below is type, elevation and masking only.
       No rule here sets a colour, so the rendered palette is byte-identical to before.
       ============================================================ */

    /* Mono micro-labels. Every eyebrow, kicker, breadcrumb and direction label on this page
       family shares one face now, which is what separates a "micro-label" from just small text.
       Deliberately sets no colour and no font-size: each rule above keeps its own, so this is a
       face-and-tracking change and nothing reflows into a different colour or scale. Tracking
       comes down from .16em because a monospace face is already wide. */
    /* .desknav is deliberately NOT in this list. It is navigation, not a label, and a monospace
       face widened it enough to wrap to three lines at 375px. CLAUDE.md records it as verified
       collision-proof at 320px in its current form; leave it in Inter Tight. */
    .article__eyebrow, .lane__eyebrow,
    .lane-card__kicker, .breadcrumb,
    .author__role {
      font-family: var(--font-mono);
      letter-spacing: .12em;
      font-weight: 500;
    }

    /* Quiet elevation on the card surfaces that previously had none. A soft ambient shadow does
       the work a border alone was doing; the hover state raises it rather than only nudging the
       card up, so the lift reads as depth instead of a jump. */
    .lane-card, .glossary-card, .sport-holding { box-shadow: var(--shadow-soft); }
    .lane-card, .glossary-card { transition: border-color .2s ease, transform .2s ease, box-shadow .2s ease; }
    .lane-card:hover, .glossary-card:hover { box-shadow: var(--shadow-lift); }

    /* ---------- author profile (/about/#joseph-bankole, build-about-page.mjs; was the author page) ---------- */
    .author { padding: 1.5rem 0 .5rem; }
    .author__head { display: flex; align-items: center; gap: 1.25rem; margin: 0 0 1.6rem; flex-wrap: wrap; }
    .author__portrait {
      width: 120px; height: 120px; border-radius: 50%; object-fit: cover; flex: 0 0 auto;
      border: 1px solid var(--accent-soft); box-shadow: var(--shadow-soft);
    }
    /* The crest stand-in is artwork, not a face: it gets padding and a transparent-friendly fit
       so it never reads as a cropped photograph of a person. */
    .author__portrait--crest { object-fit: contain; padding: .55rem; background: var(--bg-sunken); }
    .author__headtext { min-width: 0; }
    .author__headtext h1 { margin: 0 0 .35rem; }
    .author__role { font-size: .78rem; letter-spacing: .12em; text-transform: uppercase; color: var(--text-faint); margin: 0; }
    .author__bio p:first-child { color: var(--text-primary); font-size: 1.1rem; }
    .author__elsewhere { margin: 1.8rem 0 0; padding-top: 1.2rem; border-top: 1px solid var(--border-main); font-size: .9rem; }
    .author .lane__eyebrow { margin-bottom: 1rem; }
    @media (max-width: 460px) {
      .author__head { gap: 1rem; }
      .author__portrait { width: 88px; height: 88px; }
    }

    /* wire:start. The Wire and the table blocks (scripts/wire/lib/render.mjs, design-final D6).
       Calm by rule: nothing here may animate, transition, scroll sideways or clamp a headline,
       and scripts/check-wire-links.mjs fails the build if this region gains @keyframes,
       animation, marquee, line-clamp or text-overflow. Existing tokens only; the two fill-only
       tokens (--accent-fill, --ink-faint) are never text here. */
    .visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }
    .wire, .tables { margin: 2rem 0 0; }
    .wire--strip, .tables--strip { padding-top: 1.4rem; border-top: 1px solid var(--rule); }
    .wire__title { color: var(--ink); font-family: var(--display); font-weight: 400; text-transform: uppercase; letter-spacing: .02em; font-size: 1.5rem; line-height: 1.1; margin: 0 0 .35rem; }
    .wire__subline { margin: 0 0 .5rem; color: var(--ink-soft); font-size: .95rem; }
    .wire__edition { margin: 0 0 1rem; color: var(--ink-muted); font-family: var(--font-mono); font-size: .8rem; letter-spacing: .06em; text-transform: uppercase; }
    .wire__stale { text-transform: none; letter-spacing: 0; font-family: inherit; }
    .wire__list { list-style: none; margin: 0; padding: 0; }
    .wire-item { padding: 1rem 0; border-top: 1px solid var(--rule-soft); }
    .wire-item:first-child { border-top: 0; padding-top: .25rem; }
    .wire-item__meta { margin: 0 0 .3rem; color: var(--ink-muted); font-family: var(--font-mono); font-size: .75rem; letter-spacing: .08em; text-transform: uppercase; }
    .wire-item__source { color: var(--ink); font-weight: 600; }
    .wire-item__headline { margin: 0; font-family: "Fraunces", Georgia, serif; font-weight: 500; font-size: 1.12rem; line-height: 1.35; overflow-wrap: anywhere; }
    .wire-item__headline a { color: var(--ink); text-decoration: underline; text-decoration-color: var(--rule); text-underline-offset: .2em; }
    .wire-item__headline a:hover { text-decoration-color: var(--ink); }
    .wire-item__headline a:focus-visible { outline: 2px solid var(--accent-ink); outline-offset: 3px; }
    .wire-item__note { margin: .5rem 0 0; padding-left: .75rem; border-left: 2px solid var(--rule); color: var(--ink-soft); font-family: "Fraunces", Georgia, serif; font-style: italic; font-size: 1rem; line-height: 1.5; }
    .wire-item__note-label { font-family: "Inter Tight", system-ui, sans-serif; font-style: normal; font-variant: small-caps; letter-spacing: .06em; color: var(--ink-muted); margin-right: .35rem; }
    .wire__footer { margin: 1rem 0 0; color: var(--ink-muted); font-size: .85rem; line-height: 1.5; }
    .wire__more { margin: .75rem 0 0; font-size: .9rem; }
    .wire__more a { color: var(--accent-ink); }
    .wire-sport { margin: 2rem 0 0; }
    /* The sticky sport nav is about 3.3rem tall: an anchor (/wire/#nfl, /tables/#nfl) lands below it. */
    .wire-sport, .tables[id], .tblock { scroll-margin-top: 4rem; }
    .wire-sport h2 { color: var(--ink); font-family: var(--display); font-weight: 400; text-transform: uppercase; letter-spacing: .02em; font-size: 1.35rem; margin: 0 0 .5rem; padding-top: 1rem; border-top: 1px solid var(--rule); }
    .wire-sport__empty { color: var(--ink-muted); margin: 0; }
    .tblock { margin: 1.5rem 0 0; }
    .tblock__title { margin: 0 0 .5rem; color: var(--ink); font-family: "Inter Tight", system-ui, sans-serif; font-weight: 600; font-size: 1rem; }
    .tblock__table { width: 100%; border-collapse: collapse; font-size: .9rem; font-variant-numeric: tabular-nums; }
    .tblock__table th, .tblock__table td { padding: .4rem .35rem; border-bottom: 1px solid var(--rule); text-align: left; }
    .tblock__table thead th { color: var(--ink-muted); font-weight: 500; font-size: .75rem; letter-spacing: .06em; text-transform: uppercase; }
    .tblock__table .num { text-align: right; white-space: nowrap; }
    .tblock__table tr.is-highlight td { background: var(--bg-sunken); font-weight: 600; }
    .tblock__group th { padding-top: .8rem; color: var(--ink-muted); font-size: .75rem; letter-spacing: .06em; text-transform: uppercase; font-weight: 500; }
    .tblock__matches { list-style: none; margin: 0; padding: 0; }
    .tblock__match, .tblock__event { display: flex; flex-direction: column; gap: .15rem; padding: .55rem 0; border-bottom: 1px solid var(--rule); }
    .tblock__meta { color: var(--ink-muted); font-size: .8rem; }
    .tblock__teams { color: var(--ink); font-size: .95rem; }
    .tblock__score, .tblock__v { color: var(--ink-soft); font-variant-numeric: tabular-nums; margin: 0 .25rem; }
    .tblock__winner { color: var(--ink-soft); font-size: .85rem; }
    .tblock__empty { color: var(--ink-muted); margin: 0; }
    .tblock__foot { margin: .5rem 0 0; color: var(--ink-muted); font-size: .8rem; line-height: 1.5; }
    .tblock__foot a { color: var(--ink-muted); }
    /* wire:end */

    @media (prefers-reduced-motion: reduce) {
      .lane-card, .glossary-card { transition: none; }
    }
  </style>`;
}
