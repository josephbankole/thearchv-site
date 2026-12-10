import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { sanitiseWire, sanitiseItem, buildWireFeed, SPORT_KEYS, SOURCES as LIVE } from "../lib/schema.mjs";
import { renderWireStrip } from "../lib/render.mjs";
import { renderHomeWire } from "../lib/home.mjs";
import { pickTop, seenFromEditions } from "../lib/pick.mjs";
import { wireLinkProblems } from "../../check-wire-links.mjs";

/* Combat (boxing and MMA) and hockey (NHL and PWHL) on the Wire (10 Dec 2026, D-2026-12-10a).
   The registry here is the frozen fixture copy plus frozen copies of the four ESPN sources, so
   switching a live source on or off never fails the build. */
const load = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const BASE = load("./fixtures/sources.json");
const espn = (id, sport, league, sporadic, exclude = []) => ({
  id, enabled: true, sport, league, name: "ESPN", feedUrl: `https://www.espn.com/espn/rss/${league}/news`,
  format: "rss", order: "editorial", sporadic, timeZoneHint: "America/New_York", timePrecision: "date",
  prefer: [], exclude, linkHosts: ["espn.com"], terms: { url: "https://www.espn.com/espn/news/story?page=rssinfo" },
});
const SOURCES = { ...BASE, sources: [...BASE.sources,
  espn("espn-boxing", "combat", "boxing", false, ["^boxing schedule$", "\\bchampions list$"]),
  espn("espn-mma", "combat", "mma", true),
  espn("espn-nhl", "hockey", "nhl", false, ["\\bscoring tracker\\b"]),
  espn("espn-pwhl", "hockey", "pwhl", true)] };

const item = (sourceId, sport, league, n, path) => ({
  id: `${sourceId}:${String(n).padStart(12, "0")}`, sport, league, sourceId, source: "ESPN",
  headline: `${league.toUpperCase()} headline ${n}`, url: `https://www.espn.com/${path}/story/_/id/${90000000 + n}/x`,
  publishedAt: null, publishedDate: "2026-12-10", timePrecision: "date", note: null, rank: 1,
});
const base = load("./fixtures/daily/wire.json");
const raw = structuredClone(base);
raw.editions[0].date = "2026-12-10";
// Feed order deliberately puts the second league first: the strip must still show boxing then
// MMA and NHL then PWHL.
raw.editions[0].items.push(
  item("espn-mma", "combat", "mma", 1, "mma"),
  item("espn-boxing", "combat", "boxing", 2, "boxing"),
  item("espn-pwhl", "hockey", "pwhl", 3, "espn"),
  item("espn-nhl", "hockey", "nhl", 4, "nhl"),
);
const wire = sanitiseWire(raw, { quiet: true, sources: SOURCES });

test("the schema knows both keys, after basketball", () => {
  assert.deepEqual(SPORT_KEYS.slice(-3), ["basketball", "combat", "hockey"]);
});

test("every live source names a sport the schema accepts, so no enabled source's items are dropped as 'sport'", () => {
  for (const s of LIVE.sources) assert.ok(SPORT_KEYS.includes(s.sport), `${s.id}: ${s.sport}`);
});

test("combat and hockey items survive the sanitiser; a betting path does not", () => {
  assert.equal(wire.editions[0].items.filter((i) => i.sport === "combat" || i.sport === "hockey").length, 4);
  const bet = { ...item("espn-mma", "combat", "mma", 5, "mma"), url: "https://www.espn.com/espn/betting/story/_/id/39908218/x" };
  assert.equal(sanitiseItem(bet, { quiet: true, sources: SOURCES }), null);
  assert.equal(sanitiseItem({ ...item("espn-nhl", "hockey", "nhl", 6, "nhl"), sport: "ice" }, { quiet: true, sources: SOURCES }), null);
});

test("the combat strip: boxing then MMA, labelled, linked out, no image", () => {
  const html = renderWireStrip(wire, "combat", "2026-12-10");
  assert.match(html, /aria-labelledby="wire-title-combat"/);
  const leagues = [...html.matchAll(/<span class="wire-item__source">ESPN<\/span> <span aria-hidden="true">&middot;<\/span> (\w+)/g)].map((m) => m[1]);
  assert.deepEqual(leagues, ["Boxing", "MMA"]);
  assert.match(html, /href="\/wire\/#combat"/);
  assert.ok(!/<img/i.test(html));
  assert.deepEqual(wireLinkProblems(html, SOURCES), []);
});

test("the hockey strip: NHL then PWHL", () => {
  const html = renderWireStrip(wire, "hockey", "2026-12-10");
  const leagues = [...html.matchAll(/&middot;<\/span> (NHL|PWHL)\b/g)].map((m) => m[1]);
  assert.deepEqual(leagues, ["NHL", "PWHL"]);
});

test("an empty lane draws nothing: no combat or hockey item, no strip", () => {
  const only = sanitiseWire({ ...base, editions: [{ ...base.editions[0], date: "2026-12-10" }] }, { quiet: true, sources: SOURCES });
  assert.equal(renderWireStrip(only, "combat", "2026-12-10"), "");
  assert.equal(renderWireStrip(only, "hockey", "2026-12-10"), "");
});

test("the homepage block and the feed carry them after basketball, one per source", () => {
  const sports = [...renderHomeWire(wire, "2026-12-10").matchAll(/data-wire-sport="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(sports.slice(-4), ["combat", "combat", "hockey", "hockey"]);
  const f = buildWireFeed(wire, { generatedAt: "2026-12-10T10:00:00Z", sources: SOURCES });
  const got = f.items.filter((i) => i.sport === "combat" || i.sport === "hockey").map((i) => `${i.sport}/${i.league}`);
  assert.deepEqual(got.sort(), ["combat/boxing", "combat/mma", "hockey/nhl", "hockey/pwhl"]);
  assert.ok(f.recent.items.every((i) => i.sport === "football"), "recent stays football only");
});

test("boxing picks skip the prediction story and the reference pages", () => {
  const at = "Thu, 10 Dec 2026 07:49:45 EST";
  const list = [
    { title: "Boxing experts and celebrities make predictions for Tyson Fury vs. Anthony Joshua", link: "https://www.espn.com/boxing/story/_/id/1/fury-joshua-fight-prediction-picks", published: at, guid: "b1", position: 0 },
    { title: "Boxing schedule", link: "https://www.espn.com/boxing/story/_/id/12508267/boxing-schedule", published: at, guid: "b2", position: 1 },
    { title: "Women's boxing champions list", link: "https://www.espn.com/boxing/story/_/id/31302669/women-boxing-champions-list", published: at, guid: "b3", position: 2 },
    { title: "Garcia, Lopez to meet in showdown of welterweight champions Feb. 6", link: "https://www.espn.com/boxing/story/_/id/4/garcia-lopez", published: at, guid: "b4", position: 3 },
  ];
  const src = SOURCES.sources.find((s) => s.id === "espn-boxing");
  const r = pickTop(list, src, { defaults: SOURCES.defaults, seen: seenFromEditions([]), nowMs: Date.parse("2026-12-10T15:00:00Z") });
  assert.equal(r.pick.headline, "Garcia, Lopez to meet in showdown of welterweight champions Feb. 6");
  assert.equal(r.pick.sport, "combat");
  assert.equal(r.pick.league, "boxing");
});

test("NHL picks skip the emoji-led scoring tracker; the live registry carries the same exclude", () => {
  const at = "Thu, 10 Dec 2026 00:30:13 EST";
  const list = [
    { title: "\u{1F3D2} Connor McDavid Scoring Tracker: Can Oilers' star break 200 points?", link: "https://www.espn.com/nhl/story/_/id/50502384/nhl-2026-27-connor-mcdavid-scoring-200-points-stats-record-wayne-gretzky", published: at, guid: "h1", position: 0 },
    { title: "NHL trade tiers: Could we see another superstar on the move?", link: "https://www.espn.com/nhl/story/_/id/50716840/nhl-2026-27-trades-rankings-tiers", published: at, guid: "h2", position: 1 },
  ];
  for (const src of [SOURCES.sources.find((s) => s.id === "espn-nhl"), LIVE.sources.find((s) => s.id === "espn-nhl")]) {
    const r = pickTop(list, src, { defaults: SOURCES.defaults, seen: seenFromEditions([]), nowMs: Date.parse("2026-12-10T15:00:00Z") });
    assert.equal(r.pick.headline, "NHL trade tiers: Could we see another superstar on the move?");
    assert.ok(r.rejected.some((x) => /scoring tracker/.test(x.reason)), JSON.stringify(r.rejected));
  }
});
