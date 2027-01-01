/* schema.mjs: validate and sanitise the two content files, and build the two public feeds.
   Pure, no dependencies. The build is FAIL-SOFT on content: a bad item or block is dropped with a
   log line and the rest ships. Only unparseable JSON fails the build (design-final C).
   The public schemas are NEW files, versioned on their own (archv-wire/1, archv-tables/1), and
   never touch index.json or any existing feed, because shipped iOS builds decode those. */
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { linkAllowed } from "./canon.mjs";
import { compileFilters, MAX_ITEMS_CAP } from "./pick.mjs";
import { tagClubs } from "./clubs.mjs";
import { dateInZone } from "./time.mjs";

export const WIRE_SCHEMA = "archv-wire/1";
export const TABLES_SCHEMA = "archv-tables/1";
// Order is the order /wire/'s home block and the app's All tab list them in. combat (boxing and
// MMA) and hockey (NHL and PWHL) joined on 10 Dec 2026 with the two new sections (D-2026-12-10a).
export const SPORT_KEYS = ["football", "nfl", "f1", "tennis", "golf", "basketball", "combat", "hockey"];
export const TABLE_KINDS = ["standings", "ranking", "fixtures", "results", "event"];
export const EDITION_MAX_AGE_DAYS = 7;
export const BLOCK_MAX_AGE_DAYS = 14;
// The football club-news window in the feed's `recent` block: the newest edition and the six days
// before it (spec B1.7). KEEP = 7 editions in finalise-wire.mjs already holds that many.
export const RECENT_DAYS = 7;

const HERE = dirname(fileURLToPath(import.meta.url));
export const SOURCES = JSON.parse(readFileSync(join(HERE, "..", "sources.json"), "utf8"));
const ATTRIBUTION_HOSTS = ["football-data.org", "api-football.com", "github.com", "githubusercontent.com", "creativecommons.org", "wikipedia.org", "balldontlie.io", "jolpi.ca"];

// A real calendar date in YYYY-MM-DD form. The round trip rejects what Date.parse rolls over
// (2026-02-31 would otherwise become 3 March).
const isDate = (s) => {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const ms = Date.parse(s + "T00:00:00Z");
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === s;
};
const isIso = (s) => typeof s === "string" && !Number.isNaN(Date.parse(s)) && /^\d{4}-\d{2}-\d{2}T/.test(s);
const str = (s, max = 400) => typeof s === "string" && s.trim() !== "" && s.length <= max;
const log = (quiet, msg) => { if (!quiet) console.warn(`[wire-schema] ${msg}`); };

export function daysBetween(a, b) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}

/* An item is bound to its source in the registry: the sourceId must name an ENABLED source, the
   url must be on that source's own linkHosts, and the label shown is the registry's name, never
   the file's. A source switched off (terms changed, or never cleared) takes its items off the site. */
export function sanitiseItem(it, { quiet = false, sources = SOURCES } = {}) {
  const why = [];
  if (!it || typeof it !== "object") return log(quiet, "item is not an object, dropped"), null;
  const reg = sources.sources.find((s) => s.id === it.sourceId);
  if (!str(it.id, 120)) why.push("id");
  if (!SPORT_KEYS.includes(it.sport)) why.push("sport");
  if (!(it.league == null || /^[a-z0-9-]{1,20}$/.test(it.league))) why.push("league");
  if (!str(it.sourceId, 60) || !reg) why.push("sourceId");
  else if (!reg.enabled) why.push("source-disabled");
  if (!str(it.source, 60)) why.push("source");
  if (!str(it.headline, 300)) why.push("headline");
  if (!linkAllowed(it.url, reg?.linkHosts || [])) why.push("url");
  else if (reg) {
    // The registry's excludePaths (defaults plus the source's own), tested against the path the
    // way pick.mjs does. A betting or video page is dropped here, never left for the build to fail on.
    const path = new URL(it.url).pathname.toLowerCase();
    const bad = compileFilters(sources.defaults || {}, reg).paths.find((f) => f.re.test(path));
    if (bad) why.push(`excluded-path:${bad.p}`);
  }
  if (!(it.publishedAt == null || isIso(it.publishedAt))) why.push("publishedAt");
  if (!(it.publishedDate == null || isDate(it.publishedDate))) why.push("publishedDate");
  if (why.length) return log(quiet, `item ${it.id ?? "?"} dropped (${why.join(", ")})`), null;
  const note = typeof it.note === "string" && it.note.trim() && it.note.length <= 200 ? it.note.trim() : null;
  return {
    id: it.id, sport: it.sport, league: it.league ?? null, sourceId: it.sourceId, source: reg.name,
    headline: it.headline, url: it.url, publishedAt: it.publishedAt ?? null, publishedDate: it.publishedDate ?? null,
    timePrecision: it.timePrecision === "exact" ? "exact" : "date",
    firstSeenAt: isIso(it.firstSeenAt) ? it.firstSeenAt : null,
    guidKey: it.guidKey ?? null, urlKey: it.urlKey ?? null, titleKey: it.titleKey ?? null,
    note,
    // 1 is the story /wire/ and the shelves show; 2 to 6 are the club-tagged extras (spec B1.4).
    rank: Number.isInteger(it.rank) && it.rank >= 1 && it.rank <= MAX_ITEMS_CAP ? it.rank : 1,
  };
}

// The rank-1 items of an edition: the one story per source that /wire/, the sport strips, the
// homepage block and the feed's `items` carry. Extras live only in the feed's `recent`.
export const rankOne = (items) => items.filter((i) => (i.rank ?? 1) === 1);

export function sanitiseWire(raw, opts = {}) {
  const out = { version: 1, updatedAt: isIso(raw?.updatedAt) ? raw.updatedAt : null, editions: [] };
  const eds = Array.isArray(raw?.editions) ? raw.editions : [];
  const seenDates = new Set();
  for (const ed of eds) {
    if (!ed || !isDate(ed.date)) { log(opts.quiet, "edition without a valid date dropped"); continue; }
    if (seenDates.has(ed.date)) { log(opts.quiet, `duplicate edition ${ed.date} dropped`); continue; }
    seenDates.add(ed.date);
    const items = (Array.isArray(ed.items) ? ed.items : []).map((i) => sanitiseItem(i, opts)).filter(Boolean);
    const missing = (Array.isArray(ed.missing) ? ed.missing : []).filter((m) => m && str(m.sourceId, 60)).map((m) => ({ sourceId: m.sourceId, reason: String(m.reason || "unknown") }));
    out.editions.push({ date: ed.date, status: ed.status === "complete" ? "complete" : "partial", items, missing });
  }
  out.editions.sort((a, b) => (a.date < b.date ? 1 : -1));
  return out;
}

function sanitiseSource(s) {
  if (!s || !str(s.name, 80) || !str(s.attribution, 300)) return null;
  const okUrl = (u) => u == null || linkAllowed(u, ATTRIBUTION_HOSTS);
  if (!okUrl(s.url) || !okUrl(s.licenceUrl)) return null;
  return { name: s.name, attribution: s.attribution, url: s.url ?? null, licence: s.licence ?? null, licenceUrl: s.licenceUrl ?? null, adapted: !!s.adapted };
}

const CELL_OK = (v) => v === null || typeof v === "string" || (typeof v === "number" && Number.isFinite(v));

export function sanitiseBlock(b, { quiet = false } = {}) {
  const why = [];
  if (!b || typeof b !== "object") return null;
  if (!/^[a-z0-9-]{1,40}$/.test(b.id || "")) why.push("id");
  if (!TABLE_KINDS.includes(b.kind)) why.push("kind");
  if (!str(b.title, 120)) why.push("title");
  if (!isDate(b.asOf)) why.push("asOf");
  if (!Array.isArray(b.rows)) why.push("rows");
  const source = sanitiseSource(b.source);
  if (!source) why.push("source");
  const columns = Array.isArray(b.columns) ? b.columns.filter((c) => c && /^[a-z0-9_]{1,20}$/.test(c.key) && str(c.label, 20)) : [];
  if ((b.kind === "standings" || b.kind === "ranking") && !columns.length) why.push("columns");
  if (why.length) return log(quiet, `block ${b?.id ?? "?"} dropped (${why.join(", ")})`), null;
  const rows = b.rows.filter((r) => r && typeof r === "object").map((r) => {
    const row = {};
    for (const k of ["name", "short", "group", "date", "kickoff", "home", "away", "competition", "round", "venue", "city", "winner", "ends", "starts", "tour", "category", "surface"]) {
      if (typeof r[k] === "string" && r[k].length <= 120) row[k] = r[k];
    }
    // A row date the renderer cannot read ("TBD", a datetime, 31 February) is dropped, not the row.
    for (const k of ["date", "starts", "ends"]) {
      if (k in row && !isDate(row[k])) { log(quiet, `block ${b.id}: row ${k} ${JSON.stringify(row[k])} dropped`); delete row[k]; }
    }
    for (const k of ["homeScore", "awayScore"]) if (Number.isFinite(r[k])) row[k] = r[k];
    if (r.highlight === true) row.highlight = true;
    if (r.cells && typeof r.cells === "object") {
      row.cells = {};
      for (const c of columns) if (CELL_OK(r.cells[c.key])) row.cells[c.key] = r.cells[c.key];
    }
    return row;
  });
  return {
    id: b.id, kind: b.kind, league: typeof b.league === "string" ? b.league : null, title: b.title,
    asOf: b.asOf, fetchedAt: isIso(b.fetchedAt) ? b.fetchedAt : null,
    status: b.status === "held" ? "held" : "fresh", heldReason: typeof b.heldReason === "string" ? b.heldReason : null,
    heldDays: Number.isInteger(b.heldDays) ? b.heldDays : 0,
    lastFreshAsOf: isDate(b.lastFreshAsOf) ? b.lastFreshAsOf : b.asOf,
    // Optional, additive: what the data reflects, as distinct from when it was fetched (asOf).
    through: isDate(b.through) ? b.through : null,
    throughLabel: str(b.throughLabel, 80) ? b.throughLabel : null,
    compactRows: Number.isInteger(b.compactRows) ? b.compactRows : null,
    columns: columns.map((c) => ({ key: c.key, label: c.label, labelKey: typeof c.labelKey === "string" ? c.labelKey : null, align: c.align === "start" ? "start" : "end" })),
    rows, source, emptyText: typeof b.emptyText === "string" ? b.emptyText : null,
  };
}

export function sanitiseTables(raw, opts = {}) {
  const out = { version: 1, updatedAt: isIso(raw?.updatedAt) ? raw.updatedAt : null, sports: {} };
  const sports = raw && typeof raw.sports === "object" && raw.sports ? raw.sports : {};
  for (const key of SPORT_KEYS) {
    const blocks = Array.isArray(sports[key]?.blocks) ? sports[key].blocks.map((b) => sanitiseBlock(b, opts)).filter(Boolean) : [];
    if (blocks.length) out.sports[key] = { blocks };
  }
  return out;
}

// The newest edition that has any items. An empty edition (every pick vetoed) never hides the
// last real one.
export const latestEdition = (wire) => wire.editions.find((e) => e.items.length) || null;

// The one edition readers may see: the newest with items, and only if it is at most 7 days old.
export function currentEdition(wire, today) {
  const ed = latestEdition(wire);
  if (!ed) return null;
  if (daysBetween(ed.date, today) > EDITION_MAX_AGE_DAYS) return null;
  return ed;
}

// Blocks readers may see: held no more than 3 days, and fetched fresh within the last 14 days.
// Keyed on the last fresh FETCH, never on the newest result: a table fetched today is current
// through an international break or an off week.
export const blockVisible = (b, today) => b.heldDays <= 3 && daysBetween(b.lastFreshAsOf || b.asOf, today) <= BLOCK_MAX_AGE_DAYS;

const isoDay = (date, delta) => new Date(Date.parse(date + "T00:00:00Z") + delta * 86400000).toISOString().slice(0, 10);

const feedItem = (i) => ({
  id: i.id, sport: i.sport, league: i.league, source: { id: i.sourceId, name: i.source },
  headline: i.headline, url: i.url, publishedAt: i.publishedAt, publishedDate: i.publishedDate,
  timePrecision: i.timePrecision, note: i.note,
  // Additive (2026-10-28): the club keys the headline names, from clubs.json, computed here at
  // build time so a fix to the club table retags the whole window on the next build.
  clubs: tagClubs(i.headline),
});

/* `recent`, additive (spec B1.7): football items of every rank from the editions dated within
   RECENT_DAYS of the newest edition with items, newest edition first, rank ascending, one entry
   per id. null with no edition. Shipped app builds read only `items`, so six football headlines
   never land in their Football shelf unannounced. */
export function buildRecent(wire) {
  const ed = latestEdition(wire);
  if (!ed) return null;
  const to = ed.date, from = isoDay(to, -(RECENT_DAYS - 1));
  const seen = new Set();
  const items = [];
  for (const e of wire.editions.filter((x) => x.date >= from && x.date <= to).sort((a, b) => (a.date < b.date ? 1 : -1))) {
    const football = e.items.filter((i) => i.sport === "football").map((i, n) => ({ i, n }))
      .sort((a, b) => (a.i.rank ?? 1) - (b.i.rank ?? 1) || a.n - b.n);
    for (const { i } of football) {
      if (seen.has(i.id)) continue;
      seen.add(i.id);
      const { clubs, ...rest } = feedItem(i);
      items.push({ ...rest, rank: i.rank ?? 1, editionDate: e.date, clubs });
    }
  }
  return { sport: "football", from, to, items };
}

export function buildWireFeed(wire, { generatedAt, sources = SOURCES }) {
  const ed = latestEdition(wire);
  return {
    schema: WIRE_SCHEMA,
    generatedAt,
    edition: ed ? { date: ed.date, status: ed.status, timeZone: sources.editionTimeZone } : null,
    items: ed ? rankOne(ed.items).map(feedItem) : [],
    footer: sources.footer,
    recent: buildRecent(wire),
  };
}

/* A fixtures block lists games still to come. Its rows are filtered at fetch time only, so a held
   copy, or a fresh block the desk has not refetched while other commits rebuild, can still carry
   games dated before today. Drop those at build time; rows with no date are kept. Other kinds
   pass through unchanged. */
export const upcomingRows = (b, today) =>
  b.kind === "fixtures" && isDate(today) ? b.rows.filter((r) => !isDate(r.date) || r.date >= today) : b.rows;

// The build day in the edition time zone: WIRE_TODAY when a build pins it (content.mjs), else the
// day of generatedAt. null when neither reads as a date, and then nothing is filtered.
function feedToday(generatedAt) {
  if (process.env.WIRE_TODAY) return process.env.WIRE_TODAY;
  const ms = Date.parse(generatedAt);
  return Number.isNaN(ms) ? null : dateInZone(ms, SOURCES.editionTimeZone);
}

export function buildTablesFeed(tables, { generatedAt, today = feedToday(generatedAt) }) {
  const sports = Object.fromEntries(Object.entries(tables.sports).map(([k, s]) => [
    k, { ...s, blocks: s.blocks.map((b) => (b.kind === "fixtures" ? { ...b, rows: upcomingRows(b, today) } : b)) },
  ]));
  return { schema: TABLES_SCHEMA, generatedAt, updatedAt: tables.updatedAt, sports };
}
