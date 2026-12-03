/* build-rss.mjs — emits an RSS 2.0 feed at dist/feed.xml, the 30 most recent daily entries
   across all three lanes (Transfer Desk, World Cup, Football Leagues), newest first. Runs AFTER
   `vite build`, build-feed.mjs AND build-article-pages.mjs (see package.json "build"): every
   item's enclosure is the article's own generated og.png (never a headshot — see ogAsset),
   and that file must already exist on disk so its byte length can be stat'd honestly. Same
   data source as the website and the JSON app feed (src/data/*.ts, bundled via esbuild), so
   the three cannot drift: one deploy updates all of them. Output dir defaults to ./dist,
   override with CONTENT_OUT to match the other page generators.

   Each item carries BOTH <description> (the short standfirst, a teaser) and <content:encoded>
   (the full article body as HTML in CDATA, plus the illustration and the rights notice). That
   split is the syndication convention: platforms that republish, Microsoft Start among them,
   read the body from content:encoded and ignore a dek-only feed. */
import { writeFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { byDateDesc, esc, escAttr, SPORTS, laneByFeedKey, entrySeg } from "./shared/page-shell.mjs";
import { loadDayData } from "./shared/day-data.mjs";
import { sourcesAwareParagraph } from "./shared/source-links.mjs";
import { publishedAt, rfc822, newest, torontoIso } from "./shared/entry-dates.mjs";
import { isIndexable } from "./shared/retro-noindex.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.env.CONTENT_OUT || join(ROOT, "dist");
const SITE = "https://thearchv.ca";
const MAX_ITEMS = 30;
// dc:creator, the field syndication platforms read for a byline. Desk entries are The ARCHV Desk
// and long reads the publication, matching each page's own byline and JSON-LD author (Decision 1,
// approved 2026-09-23; this replaces the 2026-07-21 named-author byline for automated pages).
const DESK_CREATOR = "The ARCHV Desk";
const READ_CREATOR = "The ARCHV";
// The standing rights notice. On the site it is the footer's legal line (article pages carried a
// separate article__rights box until the 2026-09-12 declutter). Syndicated full text travels away
// from the site, so it carries the notice with it. Kept byte-identical to the old page copy.
const RIGHTS =
  "The ARCHV is an independent football-history publication, not affiliated with any governing body, league, club, or competition organiser. Club and competition names are referenced for editorial and historical commentary only and remain the property of their respective owners. Player illustrations are original stylised artwork, not photographs.";

/* ---------- the typed day data, through scripts/shared/day-data.mjs (the one loader for
   src/data/*.ts; the lanes arrive sorted newest-first, the essays in committed order) ---------- */
const {
  transferDays, worldCupDays, leaguesDays, sportDays: SPORT_DATA, longReads, readSlug, longreadHtml, longreadPlain,
  indexDecision,
} = await loadDayData({ extras: ["longReads", "readSlug", "longreadMd", "entryGates"] });
const TODAY = torontoIso().slice(0, 10);

// URL lane per data source: World Cup's internal `section` key is "worldcup" but its URL lane is
// hyphenated "world-cup" (same mapping build-article-pages.mjs / build-feed.mjs use for the
// canonical /desk/<lane>/<date>/ URL). Tag each entry with its lane, merge, sort newest-first.
// `base` is the article path prefix per lane (leading + trailing slash). Football keeps
// /desk/<lane>/ so its items are byte-identical; new sports (multi-sport, 2026-07-22) syndicate
// from /<urlBase>/questions/. New sports are empty today, so feed.xml is unchanged until they
// publish. The SPORT_DATA map ties each new sport's exported array to its base.
// Football lane bases derive from LANE_META.feedKey via laneByFeedKey — the worldcup↔world-cup
// hyphenation is declared once in page-shell.mjs, not restated here (2026-08-12 review).
const lanes = [
  { base: `/desk/${laneByFeedKey.transfer}/`, days: transferDays },
  { base: `/desk/${laneByFeedKey.worldcup}/`, days: worldCupDays },
  { base: `/desk/${laneByFeedKey.leagues}/`, days: leaguesDays },
];
for (const sport of SPORTS) {
  if (sport.key === "football") continue;
  for (const laneKey of sport.lanes) {
    lanes.push({ base: `/${sport.urlBase}/${laneKey}/`, days: SPORT_DATA[sport.key] || [] });
  }
}
// Long reads (2026-08-09). They got real URLs at /reads/<slug>/ in the same pass
// (scripts/build-reads-pages.mjs) and a feed a reader subscribes to should carry them. Mapped
// onto the same {headline, dek, body, date, base} shape the daily entries use, with the essay's
// own opening sentence as the dek because a LongRead has no standfirst field and inventing one
// would put words in the feed that are not on the page. `base` is empty and the item's path is
// carried whole in `date`-free form by articleUrl below, so these are given an explicit `path`
// instead — see articleUrl. Every essay currently on file predates the newest 30 daily entries,
// so today's feed.xml is unchanged; the next essay the engine files will syndicate.
// Since 2026-09-11 a long-read body may carry light markdown (src/lib/longreadMd.ts): the dek is
// read off its plain text, and the item carries the body pre-rendered by the same renderer the
// /reads/ page uses (`html`), so the syndicated copy keeps the links and the page and the feed
// cannot disagree. contentHtml() below prefers `html` when an item has it.
const readFirstSentence = (body) => {
  const first = longreadPlain(body).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)[0] || "";
  const m = first.match(/^.*?[.!?](?=\s|$)/);
  return (m ? m[0] : first).trim();
};
const readItems = longReads.map((r) => ({
  headline: String(r.title).replace(/\.$/, ""),
  dek: readFirstSentence(r.body),
  body: r.body,
  html: longreadHtml(r.body),
  date: r.date,
  path: `/reads/${readSlug(r.title)}/`,
}));

const items = lanes
  .flatMap(({ base, days }) => days.map((d) => ({ ...d, base })))
  // G1 (search plan week 4, 2026-10-11): a dated entry filed noindex is not syndicated, and nor is
  // a page on the staged retro noindex list (plan 1.2), which its article page renders noindex.
  .filter((it) => isIndexable(it, `${it.base}${entrySeg(it)}/`, TODAY, indexDecision))
  .concat(readItems)
  .sort(byDateDesc)
  .slice(0, MAX_ITEMS);

// Daily entries live at <base>/<date>/; a long read carries its whole path on `path` because its
// URL is slug-based, not date-based.
const articleUrl = (it) => `${SITE}${it.path ?? `${it.base}${entrySeg(it)}/`}`;

/* ---------- XML helpers ---------- */
const xmlEsc = (s = "") =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// RFC-822 dates come from the entry's own publishedAt (search plan G10, 2026-10-04), via
// scripts/shared/entry-dates.mjs. This used to stamp 12:00 -0600 on the calendar date, about seven
// hours after the 05:22 ET commit, so every new item was future-dated when a reader first fetched
// it. An entry without the field takes the date at 05:00 Toronto time.
const pubDate = (it) => rfc822(publishedAt(it));

/* ---------- full article body for <content:encoded> ----------
   description stays the short standfirst (the teaser); content:encoded carries the article, which
   is the convention every syndication platform reads. Microsoft Start and similar ingest the body
   from this element, so a feed that only carried the dek gave them nothing to publish.

   Paragraph splitting and image access reuse build-article-pages.mjs exactly (body is one string
   with blank-line paragraph breaks; image is an OPTIONAL site-relative path with imageAlt beside
   it), so the feed body and the canonical page can never disagree about what an article says.

   The closing "Sources:" paragraph is linkified through the same shared allowlist the page uses
   (scripts/shared/source-links.mjs), added 2026-08-09: until then the page named the outlets as
   links and the feed shipped them as flat text, so a reader who took the syndicated copy lost the
   one thing the sources line is for. The anchors sit inside content:encoded's CDATA section, which
   is where HTML belongs in this feed — nothing here is double-escaped, and the paragraph text is
   escaped exactly once before any link is written into it. */
function bodyHtml(text) {
  return String(text)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${sourcesAwareParagraph(p)}</p>`)
    .join("\n");
}

// CDATA is taken verbatim by the parser, so the one sequence that can break the section is "]]>".
// Splitting it across two sections leaves the bytes the consumer reconstructs unchanged.
const cdata = (html) => `<![CDATA[${String(html).replace(/\]\]>/g, "]]]]><![CDATA[>")}]]>`;

// Brand-illustrated headshot (public/heads/*.webp today), used ONLY as the illustration inside
// content:encoded — never as the enclosure (see ogAsset below for why).
function imageAsset(entry) {
  if (!entry.image) return null;
  return {
    url: `${SITE}${String(entry.image)}`,
    alt: entry.imageAlt ?? entry.headline,
  };
}

// The enclosure is ALWAYS the article's own generated OG card (dist/<base>/<date>/og.png, built
// by build-article-pages.mjs earlier in the chain), never a headshot (2026-08-07). Flipboard's
// RSS guidelines refuse to display an image reused across items (only one article keeps it, the
// rest go imageless — several headshots were shared by multiple articles) and want the smallest
// image dimension >= 500px (the headshots are ~240px). Each og.png is unique per article at
// 1200x630, satisfying both. The length is the byte size of the file actually on disk, and if
// the card was never generated the item simply carries no enclosure rather than a fabricated one.
function ogAsset(it) {
  // Long reads have no per-item card (they share the site-wide /og.jpg), so they take the same
  // route a daily entry whose card failed to render takes: no enclosure at all, never a
  // fabricated one.
  if (it.path) return null;
  const rel = `${it.base}${entrySeg(it)}/og.png`;
  try {
    const bytes = statSync(join(OUT, ...rel.split("/").filter(Boolean))).size;
    return { url: `${SITE}${rel}`, type: "image/png", bytes };
  } catch {
    return null;
  }
}

// The article as a self-contained HTML fragment: standfirst, illustration, body, rights notice.
// Absolute image URL because the fragment is read far away from thearchv.ca. No width/height:
// the real pixel size is not read here, and a wrong dimension is worse than none.
/* content:encoded is republished away from thearchv.ca (Flipboard, Microsoft Start and other
   readers) with no xml:base, so a site-root link such as href="/reads/x/" from the long-read
   markdown would resolve against the reader's host. Make every site-root href absolute; a
   protocol-relative "//" href is left alone (longreadMd never emits one). */
const absoluteLinks = (html) => String(html).replace(/(<a\b[^>]*?\shref=")\/(?!\/)/g, `$1${SITE}/`);

function contentHtml(entry, img) {
  const parts = [`<p><strong>${esc(entry.dek)}</strong></p>`];
  if (img) parts.push(`<figure><img src="${escAttr(img.url)}" alt="${escAttr(img.alt)}" /></figure>`);
  parts.push(absoluteLinks(entry.html ?? bodyHtml(entry.body)));
  parts.push(`<p>${esc(RIGHTS)}</p>`);
  return parts.filter(Boolean).join("\n");
}

/* ---------- compose the RSS 2.0 document ---------- */
// lastBuildDate is the newest item's own time, not the build clock: the channel changed when its
// newest item did.
const lastBuild = items.length ? rfc822(newest(items.map((it) => publishedAt(it)))) : rfc822(new Date().toISOString().slice(0, 10));

const itemXml = items
  .map((it) => {
    const url = articleUrl(it);
    const img = imageAsset(it);
    // enclosure needs an honest byte length, so it is emitted only when the og.png was actually
    // found on disk. Same discipline as build-feed.mjs's infogram fields: the feed never
    // advertises an asset it could not confirm. The <img> inside content:encoded is
    // unconditional, so a missing local file still syndicates the picture.
    const enc = ogAsset(it);
    const enclosure = enc
      ? `\n      <enclosure url="${xmlEsc(enc.url)}" length="${enc.bytes}" type="${enc.type}" />`
      : "";
    return `    <item>
      <title>${xmlEsc(it.headline)}</title>
      <link>${xmlEsc(url)}</link>
      <guid isPermaLink="true">${xmlEsc(url)}</guid>
      <description>${xmlEsc(it.dek)}</description>
      <content:encoded>${cdata(contentHtml(it, img))}</content:encoded>
      <pubDate>${pubDate(it)}</pubDate>
      <dc:creator>${xmlEsc(it.path ? READ_CREATOR : DESK_CREATOR)}</dc:creator>${enclosure}
    </item>`;
  })
  .join("\n");

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>The ARCHV</title>
    <link>${SITE}/</link>
    <atom:link href="${SITE}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Football reporting from The ARCHV, with a trusted source named for every claim: Manchester United transfers, international football and the leagues.</description>
    <language>en-GB</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
${itemXml}
  </channel>
</rss>
`;

writeFileSync(join(OUT, "feed.xml"), xml);
console.log(`[build-rss] wrote ${items.length} item(s) to ${OUT}/feed.xml (newest ${items[0]?.date ?? "none"})`);
