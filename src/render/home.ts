// Server-rendered front page.
//
// WHY THIS EXISTS. Until phase 2A the homepage shipped three empty <div> rails and filled them
// from JS strings at runtime: a reader with no JS reached the desks and found nothing, and the
// full text of every desk entry (12,000-plus words, growing daily) rode into a content-hashed
// bundle that therefore re-hashed and re-downloaded every morning. This module renders the same
// data into the built HTML instead. The bundle now enhances what is already on the page —
// analytics, the masthead menu, the long-reads animation — rather than creating it.
//
// It runs inside vite.config.ts (the archvHome() plugin, transformIndexHtml), which means it
// runs in dev AND in build, so what a developer sees is what ships. It imports the same
// src/data/*.ts files the feed builder reads, so the front page and dist/feed/*.json can never
// describe different days.
//
// NOTHING HERE MAY EMIT A <script> TAG. index.html carries exactly one inline bootstrap script
// and scripts/check-csp-hash.mjs asserts that; an injected second one would break the CSP gate.
//
// 2026-10-13 (founder): the front page was cut back to the live scores strip, the day's story
// (the lead and "Today at the desk"), the Desk Brief and a few posters. The three desk bands, the
// legends wall and the long-reads accordion came off it, and so did their renderers: renderBands,
// renderLegends, renderLongReads and the card helpers (chip, cardArt) that only they used. The
// desks, the legends and the long reads all have their own pages (/desk/<lane>/, /legends/,
// /reads/), listed in the masthead menu.
import type { DayEntry } from '../data/worldCupDays';
import { leaguesDays } from '../data/leaguesDays';
import { readLabel } from '../lib/readTime';
import { longreadPlain } from '../lib/longreadMd';
import { longReads } from '../data/longReads';
import { readPath } from '../data/readSlug';
import { entrySources } from '../lib/entryGates';
import { transferDays } from '../data/transferDays';
import { worldCupDays } from '../data/worldCupDays';
import { entryArt, photoCreditHtml } from './illustrated';
import { nflDays } from '../data/nflDays';
import { f1Days } from '../data/f1Days';
import { tennisDays } from '../data/tennisDays';
import { golfDays } from '../data/golfDays';
import { basketballDays } from '../data/basketballDays';
import { baseballDays } from '../data/baseballDays';
import { combatDays } from '../data/combatDays';
import { hockeyDays } from '../data/hockeyDays';
import { sports } from '../data/sports';
/* The lead photo is a 160px circle (2026-11-26, load time): a phone at 2x takes the 320px thumb
   (about 10 KB) and only a 3x screen takes the 640px square. Thumbs for public/photos/sq/ are made
   by scripts/build-thumbs.mjs (the photos/sq shelf), so every photo row has them. */
const isPhotoSquare = (src: string): boolean => /^\/photos\/sq\/[a-z0-9-]+\.webp$/.test(src);
const leadPhotoSrc = (src: string): string => (isPhotoSquare(src) ? `/thumbs/320${src}` : src);
// The square's own width is the descriptor: a few originals were small, so their square is under 640.
const leadPhotoSrcset = (src: string, size = 640): string =>
  isPhotoSquare(src) ? ` srcset="/thumbs/320${src} 320w, ${src} ${size}w" sizes="160px"` : '';
// A small slot: the 128px thumb covers it up to 2x, the 320px one covers 3x.
const smallPhotoSrcset = (src: string, slot: number): string =>
  isPhotoSquare(src) ? ` srcset="/thumbs/128${src} 128w, /thumbs/320${src} 320w" sizes="${slot}px"` : '';

import seasonal from '../../scripts/data/seasonal-tiles.json';

/* ---------- escaping ---------- */
// Every interpolated field below comes from src/data/*.ts, committed by the daily desk job
// rather than hand-typed here, so it is escaped on the way into the markup without exception.
const esc = (s: unknown): string =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/* ---------- lanes ----------
   `key` is the FEED KEY and is load-bearing: dist/feed/*.json carries it as `section`, and the
   iOS app renders its shelves off that value (archv-feed/3, CLAUDE.md "the feed contract").
   `urlLane` is the URL segment, which differs for World Cup only. Neither may be renamed here.
   (The `anchor` field went on 2026-10-13 with the bands: #football-leagues, #transfer-desk and
   #world-cup no longer exist on the page, and src/ui/movedAnchors.ts sends them to the desks.) */
interface Lane {
  key: 'leagues' | 'transfer' | 'worldcup';
  urlLane: 'leagues' | 'transfer' | 'world-cup';
  label: string;
  desk: string;
  days: DayEntry[];
}

const LANES: Lane[] = [
  { key: 'leagues', urlLane: 'leagues', label: 'Football Leagues', desk: 'The Leagues Desk', days: leaguesDays },
  { key: 'transfer', urlLane: 'transfer', label: 'Transfer Desk', desk: 'The Transfer Desk', days: transferDays },
  { key: 'worldcup', urlLane: 'world-cup', label: 'International Football', desk: 'The International Desk', days: worldCupDays },
];

const byDateDesc = (a: DayEntry, b: DayEntry): number => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

const sorted = (days: DayEntry[]): DayEntry[] => [...days].sort(byDateDesc);

interface Item {
  entry: DayEntry;
  lane: Lane;
}

// Every entry across the three football lanes, newest first. Lane order breaks a date tie, so
// the same data always produces the same page (a build that reorders itself is a diff nobody
// can review).
function allItems(): Item[] {
  const out: Item[] = [];
  LANES.forEach((lane) => sorted(lane.days).forEach((entry) => out.push({ entry, lane })));
  return out.sort((a, b) => byDateDesc(a.entry, b.entry));
}

// A front page is not a reverse-chronological dump. Sorting the three desks by date alone puts
// whichever desk filed most recently at the top of the brief six times in a row
// (the transfer desk files daily in a window; the leagues desk does not). Round-robin takes the
// newest unused entry from each lane in turn, so a reader always sees all three desks, and
// within a lane the order is still newest first.
function roundRobin(limit: number): Item[] {
  const queues = LANES.map((lane) => sorted(lane.days).map((entry) => ({ entry, lane })));
  const out: Item[] = [];
  for (let round = 0; out.length < limit; round += 1) {
    let took = false;
    for (const q of queues) {
      const next = q[round];
      if (!next) continue;
      out.push(next);
      took = true;
      if (out.length === limit) break;
    }
    if (!took) break;
  }
  return out;
}

const articleUrl = (lane: Lane, entry: DayEntry): string => `/desk/${lane.urlLane}/${entry.date}/`;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Dates are formatted from the ISO string by hand rather than through Date, which would apply
// the build machine's timezone to a date-only value and can slide it by a day.
function longDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  const month = MONTHS[parseInt(m, 10) - 1];
  if (!month) return iso;
  return `${parseInt(d, 10)} ${month} ${y}`;
}
function shortDate(iso: string): string {
  const [, m, d] = iso.split('-');
  const month = MONTHS[parseInt(m, 10) - 1];
  if (!month) return iso;
  return `${parseInt(d, 10)} ${month.slice(0, 3)}`;
}

// The lead's sourcing line names the outlets the entry itself names (search plan 3.3). It used to
// read "Checked against two sources" on every lead, whatever the entry said. With no sources
// array (an entry filed before G4) it points at how we check instead of claiming a count. The
// how-we-verify link stays (/about/#how-we-verify since the 2026-10-19 About merge; it was
// /standards/): it is the front page's only route to the verification policy.
function leadSources(entry: DayEntry): string {
  const outlets = [...new Set(entrySources(entry).map((s) => s.outlet))];
  if (!outlets.length) return '<span><a href="/about/#how-we-verify"><b>How we check</b></a></span>';
  return `<span>Sources: <a href="/about/#how-we-verify"><b>${esc(outlets.join(', '))}</b></a></span>`;
}

/* ---------- the wire: BACK 2026-10-28 (founder), as a static list ----------
   The founder asked for the Wire on the front page, before the Dispatch block. It is not the
   marquee removed on 2026-09-12 (`renderWire()`: nine round-robin headlines in a CSS loop, the
   second track aria-hidden yet still holding focusable links, the one accessibility audit the front
   page failed). It is the day's edition as a plain list, one headline per source, the same markup
   as /wire/ and the sport strips, mirroring the app's All-tab Wire shelf. The renderer is
   renderHomeWire() in scripts/wire/lib/home.mjs, mounted at `<!--archv:wire-->` by vite.config.ts,
   so it lives beside the rest of the Wire code rather than here.
   The block is static: the edition date and the "No new edition since then." line are worked out
   when the page is built. That holds because every Wire commit lands on main through
   archv-site-put-daily.mjs, and each of those pushes starts a "Deploy to GitHub Pages" run (checked
   in the Actions log on 2026-10-28: the Wire commits of 25 to 28 October, 6b6d0b4 among them, each
   have their own successful run). A day with no desk commit leaves the last edition up with the
   stale line, never a wrong "today". */

/* ---------- the lead ---------- */
export function renderLead(level: 1 | 2 = 1): string {
  const items = allItems();
  const top = items[0];
  if (!top) return '';
  const { entry, lane } = top;
  const url = articleUrl(lane, entry);

  // The lead panel only takes a drawn FACE. A club badge is a mark and belongs on a card, not
  // under a caption reading "Original ARCHV illustration" beside the day's biggest story.
  const leadArt = entryArt(entry);
  // A Commons photograph (founder ruling, 21 Nov 2026) draws from its square crop with its
  // credit line as the caption: author linked to the file page, licence to its deed.
  const art =
    leadArt && leadArt.kind === 'photo'
      ? `<figure class="lead__art lead__art--photo">
          <img src="${esc(leadPhotoSrc(leadArt.square ?? leadArt.src))}"${leadPhotoSrcset(leadArt.square ?? leadArt.src, leadArt.squareSize)} alt="${esc(leadArt.alt)}" width="160" height="160" loading="eager" fetchpriority="high" decoding="async" />
          ${photoCreditHtml(leadArt, esc) ? `<figcaption>${photoCreditHtml(leadArt, esc)}</figcaption>` : ''}
        </figure>`
      : leadArt && leadArt.kind !== 'club'
      ? `<figure class="lead__art">
          <img src="${esc(leadArt.src)}" alt="${esc(leadArt.alt)}" width="160" height="160" loading="eager" fetchpriority="high" decoding="async" />
          <figcaption>Original ARCHV illustration.</figcaption>
        </figure>`
      : '';

  // THE DESK-IN-NUMBERS PANEL WAS REMOVED 2026-08-24 (founder), along with the illustrated
  // library band below. It was an <aside class="lead__panel"> carrying an entry count, a desk
  // count, a "photographs used: 0" line and a note linking to /standards/ (now /about/#how-we-verify).
  // Two things inside it were NOT part of what was removed and are kept here rather than lost
  // with the container: the drawn lead portrait, which is the only art at the top of the page,
  // now sits in the main column; and the how-we-verify link, which was the front page's only route
  // to the verification policy, now rides on the "two sources" line in the meta row where the
  // claim it backs already was.
  // `.lead__grid` went to a single column in the same change. It was `1.7fr 1fr`, so leaving it
  // would have held an empty right-hand column the width of the deleted panel.
  return `<div class="lead__main">
        <span class="kicker">${esc(lane.label)} &middot; ${esc(longDate(entry.date))}</span>
        <h${level} class="lead__title"><a href="${esc(url)}" data-desk-card data-lane="${esc(lane.key)}" data-date="${esc(entry.date)}" data-day="${esc(entry.day)}">${esc(entry.headline)}</a></h${level}>
        <p class="lead__dek">${esc(entry.dek)}</p>
        <p class="lead__meta"><span>Filed by <b>${esc(lane.desk)}</b></span>${leadSources(entry)}<span><b>${esc(readLabel(entry.dek, entry.body))}</b></span></p>
        <p class="lead__cta"><a class="btn-solid" href="${esc(url)}">Read the story</a><a class="btn-ghost" href="/desk/${esc(lane.urlLane)}/">Every ${esc(lane.label)} story</a></p>
        ${art}
      </div>`;
}

/* ---------- the illustrated library: REMOVED 2026-08-24 (founder) ----------
   `renderLibrary()` built a band of every drawn portrait in the registry, at band index 04,
   under the id `illustrated-library`. Removed on the founder's call along with the desk-in-numbers
   panel above. The registry itself is untouched and still feeds `entryArt()`, which is what puts
   faces on cards, articles and share images, so this removed a display surface and not the art.
   Removed with it: the `<!--archv:library-->` marker in index.html, its entry in the archvHome()
   plugin map in vite.config.ts, the nav row in src/ui/chrome.ts, and the `.hslib` rules in
   src/style.css. The `PLAYERS` import went too, because noUnusedLocals is on and would have
   failed the build on a dangling one. */

/* ---------- the legends wall and the long reads: REMOVED 2026-10-13 (founder) ----------
   `renderLegends()` and `renderLongReads()` filled the legends wall and the long-reads accordion.
   Both sections left the front page when it was cut back to the scores strip, the day's story, the
   Desk Brief and a few posters. The Legends have /legends/ (build-section-pages.mjs) and the
   essays have /reads/ and one page each (build-reads-pages.mjs), and both are in the masthead
   menu. The `<!--archv:legends-->` and `<!--archv:longreads-->` markers went from index.html and
   from the archvHome() plugin map in vite.config.ts in the same commit, since the plugin throws on
   a marker with no renderer. src/components/longReads.ts, which animated the accordion, is gone too. */

/* ---------- the desk brief ----------
   A side rail beside the three desk bands until 2026-10-13; now a full-width block of its own,
   since the bands came off the front page. It still takes one entry from each desk in turn
   (roundRobin) so a reader sees all three, newest first within a desk, and it ended in a "The
   ARCHV Dispatch / Read the Dispatch" box until 2026-10-12 (the Dispatch is paused, D-2026-10-06a). */
export function renderBrief(): string {
  const lead = allItems()[0];
  const items = roundRobin(7)
    .filter((i) => !lead || i.entry !== lead.entry)
    .slice(0, 6);
  const lines = items
    .map(
      ({ entry, lane }) => `<li><a href="${esc(articleUrl(lane, entry))}">
              <time datetime="${esc(entry.date)}">${esc(shortDate(entry.date))} &middot; ${esc(lane.label)}</time>
              <b>${esc(entry.headline)}</b>
            </a></li>`
    )
    .join('\n            ');
  return `<h2 class="brief__title">The Desk Brief</h2>
        <p class="brief__sub">The three football desks, newest first</p>
        <ul class="brief__list">
            ${lines}
        </ul>`;
}

/* ---------- the dispatch (long reads) ----------
   In the spot "Today at the desk" held until 2026-10-13 (founder: "remove today at the desk, it
   repeats the football leagues ... instead have the long reads there ... substack articles"). Every
   long read is a Dispatch issue copied word for word from Substack, so this lists the three newest,
   each a whole-row link to its /reads/ page, plus a link to the full list. */
const HOME_READS = 3;

export function renderReads(): string {
  const reads = [...longReads].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, HOME_READS);
  const items = reads
    .map(
      (r) => `<li class="homereads__item${r.photo?.square ? ' homereads__item--photo' : ''}"><a href="${esc(readPath(r.title))}">
              ${r.photo?.square ? `<img class="homereads__thumb" src="${esc(leadPhotoSrc(r.photo.square))}"${smallPhotoSrcset(r.photo.square, 48)} alt="${esc(r.photo.alt)}" width="48" height="48" loading="lazy" decoding="async" />` : ''}
              <span class="homereads__kicker">${esc(longDate(r.date))}</span>
              <span class="homereads__headline">${esc(r.title)}</span>
              <span class="homereads__time">${esc(readLabel(longreadPlain(r.body)))}</span>
            </a></li>`
    )
    .join('\n            ');
  return `<h2 class="homereads__title" id="homereads-title">The Dispatch</h2>
          <a class="homereads__all" href="/reads/">All issues</a>
        <ul class="homereads__list">
            ${items}
        </ul>`;
}

/* ---------- the dateline: REMOVED 2026-09-12 (site declutter) ----------
   `renderDateline()` filled a strip above the masthead reading "Latest filed <date>", which the
   "Today at the desk" block already states lower down. Marker, markup and `.topbar` CSS went with
   it. */

/* ---------- the shop section (2026-10-28; seasonal since 2026-11-25) ----------
   The front page's last section. Until 2026-11-25 it held four Manchester United poster tiles that
   linked to Etsy listings; the founder took that stale block off ("we can instead highlight our
   seasonal items and link to the shop") the day the Etsy shop was cut back. It now shows four
   products from https://shop.thearchv.ca, read from scripts/data/seasonal-tiles.json: the tiles
   carrying a `home` order (1 to 4), each linking to its product page, plus a link to the whole
   range and one to /posters/. build-feed.mjs publishes the same four, the title and the lede as
   /feed/home-covers.json for the app, so one edit to that file rotates both.
   The grid keeps the archive section's classes and the 900x675 tile size, so nothing in the CSS
   moved. Shop links open in the same window, as every Shop link on the site does since
   2026-11-24, and carry data-shop so analytics counts them as shop_click (store 'shopify'). */
const HOME_COVERS = 4;
export const SHOP_HOST = 'https://shop.thearchv.ca';
const attr = (s: unknown): string =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type SeasonalTile = { handle: string; name: string; image: string; alt: string; home?: number };
type Seasonal = { kicker: string; title: string; lede: string; collection: { label: string; url: string }; tiles: SeasonalTile[] };
const season = seasonal as Seasonal;

export const productUrl = (t: SeasonalTile): string => `${SHOP_HOST}/products/${t.handle}`;

export function homeTiles(): SeasonalTile[] {
  return season.tiles
    .filter((t) => typeof t.home === 'number')
    .sort((a, b) => (a.home as number) - (b.home as number))
    .slice(0, HOME_COVERS);
}

export function renderCovers(): string {
  const tiles = homeTiles();
  if (tiles.length !== HOME_COVERS) {
    // Same rule as the markers: a front page with three tiles is a defect, not a layout.
    throw new Error(`[home] expected ${HOME_COVERS} seasonal tiles with a home order, found ${tiles.length}`);
  }
  for (const t of tiles) {
    if (!/^[a-z0-9-]+$/.test(t.handle) || !t.name || !t.alt || !t.image.startsWith('/shop/')) {
      throw new Error(`[home] incomplete seasonal tile: ${JSON.stringify(t)}`);
    }
  }
  if (!season.collection.url.startsWith(`${SHOP_HOST}/`)) {
    throw new Error(`[home] the range link must be on ${SHOP_HOST}: ${season.collection.url}`);
  }
  const items = tiles
    .map(
      (t) =>
        `<li><a href="${attr(productUrl(t))}" data-shop="seasonal"><img src="${attr(t.image)}" alt="${attr(t.alt)}" loading="lazy" width="900" height="675" /><span>${attr(t.name)}</span></a></li>`,
    )
    .join('\n              ');
  return `<div class="wrap">
          <p class="section-index">${attr(season.kicker)}</p>
          <h2 class="archive__title" data-reveal>${attr(season.title)}</h2>
          <p class="archive__lede" data-reveal>${attr(season.lede)}</p>
        </div>
        <div class="wrap archive__covers">
          <ul class="archive__covers-grid" aria-label="${attr(season.title.replace(/\.$/, ''))}" data-stagger>
              ${items}
          </ul>
          <p class="archive__covers-links">
            <a class="archive__covers-all" href="${attr(season.collection.url)}" data-shop="seasonal-all">${attr(season.collection.label)}</a>
            <a class="archive__covers-all" href="/posters/">See all the posters</a>
          </p>
        </div>`;
}

/* ---------- the landing page (founder, 3 Dec 2026) ----------
   "/" became a landing page across every sport, separate from football, which moved to /football/
   (football/index.html, the old front page's lead and Desk Brief). The layout follows the shape the
   founder pointed at (a big lead on the left with its picture, a column of smaller stories with
   thumbnails, a Headlines list on the right) in the ARCHV's own type and tokens.

   One pool: every football desk entry and every sport desk entry, newest first (publishedAt when
   the desk stamped it, else the date). The lead is the newest. The column takes the newest entry of
   each other sport in turn, so a reader sees more than one sport even on a day only football
   filed. Headlines is the next newest across the pool. Transfer stories count as football here:
   the transfer desk lives under /football/ (founder, 3 Dec 2026). Every URL is the entry's own
   canonical page, slug included (entrySeg in page-shell.mjs, mirrored below). */
interface FrontItem {
  entry: DayEntry;
  sport: string; // the sport key
  label: string; // "Football" or the sport's label
  desk: string; // the desk line under it
  url: string;
  feedKey: string; // the feed key (leagues / transfer / worldcup, or the sport key), for analytics
}

const sportLabel = (key: string): string => sports.find((s) => s.key === key)?.label ?? key;
// MIRRORED from entrySeg() in scripts/shared/page-shell.mjs.
const entrySeg = (e: DayEntry): string => (e.slug ? `${e.date}/${e.slug}` : e.date);
const SPORT_DAYS: [string, DayEntry[]][] = [
  ['nfl', nflDays],
  ['f1', f1Days],
  ['tennis', tennisDays],
  ['golf', golfDays],
  ['basketball', basketballDays],
  ['baseball', baseballDays],
  ['combat', combatDays],
  ['hockey', hockeyDays],
];
const stamp = (e: DayEntry): string => e.publishedAt ?? `${e.date}T00:00:00`;
const newestFirst = (a: FrontItem, b: FrontItem): number =>
  a.entry.date < b.entry.date ? 1 : a.entry.date > b.entry.date ? -1 : stamp(a.entry) < stamp(b.entry) ? 1 : stamp(a.entry) > stamp(b.entry) ? -1 : 0;

export function frontPool(): FrontItem[] {
  const out: FrontItem[] = [];
  for (const lane of LANES) {
    for (const entry of lane.days) out.push({ entry, sport: 'football', label: 'Football', desk: lane.label, url: articleUrl(lane, entry), feedKey: lane.key });
  }
  for (const [key, days] of SPORT_DAYS) {
    for (const entry of days) out.push({ entry, sport: key, label: sportLabel(key), desk: 'Question Desk', url: `/${key}/questions/${entrySeg(entry)}/`, feedKey: key });
  }
  return out.sort(newestFirst);
}

// The picture for a card: a photograph's square crop (its 320px thumb), a drawn portrait, or a
// club badge; null when the chain finds nothing (then the card prints no image at all).
function cardPicture(item: FrontItem, size: number): string {
  const art = entryArt(item.entry);
  if (!art) return '';
  const src = art.kind === 'photo' ? leadPhotoSrc(art.square ?? art.src) : art.src;
  return `<img class="front__thumb" src="${esc(src)}" alt="${esc(art.alt)}" width="${size}" height="${size}" loading="lazy" decoding="async" />`;
}

function frontLead(item: FrontItem): string {
  const art = entryArt(item.entry);
  let figure = '';
  if (art && art.kind === 'photo') {
    const credit = photoCreditHtml(art, esc);
    figure = `<figure class="front__leadart front__leadart--photo">
          <img src="${esc(art.src)}" alt="${esc(art.alt)}" width="${art.width}" height="${art.height}" loading="eager" fetchpriority="high" decoding="async" />
          ${credit ? `<figcaption>${credit}</figcaption>` : ''}
        </figure>`;
  } else if (art && art.kind !== 'club') {
    figure = `<figure class="front__leadart">
          <img src="${esc(art.src)}" alt="${esc(art.alt)}" width="${art.width || 600}" height="${art.height || 600}" loading="eager" fetchpriority="high" decoding="async" />
          <figcaption>Original ARCHV illustration.</figcaption>
        </figure>`;
  }
  const e = item.entry;
  return `<article class="front__lead">
        ${figure}
        <p class="front__kicker"><span class="front__sport">${esc(item.label)}</span> ${esc(item.desk)}</p>
        <h1 class="front__leadtitle"><a href="${esc(item.url)}" data-desk-card data-lane="${esc(item.feedKey)}" data-date="${esc(e.date)}" data-day="${esc(e.day)}">${esc(e.headline)}</a></h1>
        <p class="front__dek">${esc(e.dek)}</p>
        <p class="front__byline">The ARCHV Desk &middot; <time datetime="${esc(e.date)}">${esc(longDate(e.date))}</time> &middot; ${esc(readLabel(e.dek, e.body))}</p>
      </article>`;
}

// The lead is the newest Manchester United story (founder, 6 Dec 2026: "id rather it lead with the
// newest manchester united story"). A United story is a football entry whose headline, standfirst
// or seoTitle names Manchester United. If none was filed in the last LEAD_UNITED_DAYS days the
// lead falls back to the newest entry across every desk, so the top of the page never goes stale.
const LEAD_UNITED_DAYS = 14;
const UNITED_RE = /\bManchester United\b/;
export function isUnitedStory(item: FrontItem): boolean {
  if (item.sport !== 'football') return false;
  const e = item.entry;
  return UNITED_RE.test(`${e.headline} ${e.dek} ${e.seoTitle ?? ''}`);
}
export function pickLead(pool: FrontItem[], today = new Date()): FrontItem | undefined {
  const cutoff = new Date(today.getTime() - LEAD_UNITED_DAYS * 86400000).toISOString().slice(0, 10);
  return pool.find((i) => isUnitedStory(i) && i.entry.date >= cutoff) ?? pool[0];
}
// Five headlines, the newest stories not already on the page (founder, 6 Dec 2026: "headlines
// should include 5 articles, lets go with the 5 newest articles"; it was three from 3 Dec).
export const FRONT_HEADLINES = 5;

export function renderFront(): string {
  const pool = frontPool();
  const lead = pickLead(pool);
  if (!lead) return '';
  // The column: the newest entry from each sport other than the lead's, then the newest left over,
  // up to four, newest first.
  const used = new Set<DayEntry>([lead.entry]);
  const column: FrontItem[] = [];
  const seenSport = new Set<string>([lead.sport]);
  for (const item of pool) {
    if (column.length === 4) break;
    if (used.has(item.entry) || seenSport.has(item.sport)) continue;
    column.push(item);
    used.add(item.entry);
    seenSport.add(item.sport);
  }
  for (const item of pool) {
    if (column.length === 4) break;
    if (used.has(item.entry)) continue;
    column.push(item);
    used.add(item.entry);
  }
  column.sort(newestFirst);
  const headlines = pool.filter((i) => !used.has(i.entry)).slice(0, FRONT_HEADLINES);

  const colHtml = column
    .map(
      (i) => `<li class="front__story"><a href="${esc(i.url)}">
            ${cardPicture(i, 96)}
            <span class="front__storytext">
              <span class="front__kicker"><span class="front__sport">${esc(i.label)}</span> <time datetime="${esc(i.entry.date)}">${esc(shortDate(i.entry.date))}</time></span>
              <span class="front__storytitle">${esc(i.entry.headline)}</span>
            </span>
          </a></li>`,
    )
    .join('\n          ');
  const headHtml = headlines
    .map(
      // Each headline carries its photo's square thumb, like the column (founder, 4 Dec 2026:
      // "headline article photos are not showing on home").
      (i) => `<li><a href="${esc(i.url)}">${cardPicture(i, 64)}<span class="front__headtext"><span class="front__kicker"><span class="front__sport">${esc(i.label)}</span> <time datetime="${esc(i.entry.date)}">${esc(shortDate(i.entry.date))}</time></span><span class="front__headline">${esc(i.entry.headline)}</span></span></a></li>`,
    )
    .join('\n            ');
  return `<div class="wrap front__grid">
      ${frontLead(lead)}
      <section class="front__column" aria-label="More stories">
        <ul class="front__stories">
          ${colHtml}
        </ul>
      </section>
      <aside class="front__headlines" aria-labelledby="front-headlines-title">
        <h2 class="front__headlines-title" id="front-headlines-title">Headlines</h2>
        <ol class="front__headlines-list">
            ${headHtml}
        </ol>
      </aside>
    </div>`;
}
