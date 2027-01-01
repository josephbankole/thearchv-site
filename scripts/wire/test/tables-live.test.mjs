/* The football tables from the site's own live-scores files. The seasons here are made up (a full
   round robin), in the shape of archv-team/1. Nothing touches the network. */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as football from "../tables/football.mjs";
import { standings, united, roundOf, readLive, LIVE_BASE, UNITED_ID } from "../tables/live-football.mjs";
import { sanitiseBlock } from "../lib/schema.mjs";
import { fresh } from "../tables/common.mjs";

const TODAY = "2026-12-15", NOW = Date.parse("2026-12-15T10:20:00Z");
const OPTS = { season: 2026, nowMs: NOW };
const DAY = 86_400_000;
const PL_IDS = [33, 42, 50, 51, 40, 63, 55, 49, 66, 34, 35, 64, 47, 65, 45, 746, 1346, 36, 52, 57];
const CL_IDS = [33, 42, 50, 40, 66, ...Array.from({ length: 31 }, (_, i) => 9000 + i)];
const side = (id, goals) => ({ id, name: `Club ${id}`, goals });
const match = (id, key, round, at, h, a, played) => ({
  id, competition: { key, name: key, round }, kickoff: new Date(at).toISOString().replace(".000Z", "+00:00"),
  status: { code: played ? "FT" : "NS", minute: null, extra: null, live: false, finished: played },
  home: side(h, played ? (h * 7 + id) % 4 : null), away: side(a, played ? (a * 5 + id) % 3 : null), penalties: null, venue: null, detail: null,
});

// 38 rounds, one a week from 15 August: 17 played by TODAY.
function premierLeague() {
  const out = [], n = 20, ring = PL_IDS.slice(1);
  for (let r = 0; r < 38; r++) {
    const line = [PL_IDS[0], ...ring.map((_, i) => ring[(i + r) % 19])];
    const at = Date.parse("2026-08-15T14:00:00Z") + r * 7 * DAY;
    for (let i = 0; i < n / 2; i++) {
      const [h, a] = r < 19 === (i + r) % 2 > 0 ? [line[i], line[n - 1 - i]] : [line[n - 1 - i], line[i]];
      out.push(match(1000 + out.length, "premier-league", `Regular Season - ${r + 1}`, at, h, a, at < NOW));
    }
  }
  return out;
}
// Eight rounds of 18: six played, two in January.
function championsLeague() {
  const out = [], n = 36, ring = CL_IDS.slice(1);
  for (let r = 0; r < 8; r++) {
    const line = [CL_IDS[0], ...ring.map((_, i) => ring[(i + r) % 35])];
    const at = r < 6 ? Date.parse("2026-09-09T19:00:00Z") + r * 14 * DAY : Date.parse("2027-01-20T20:00:00Z") + (r - 6) * 7 * DAY;
    for (let i = 0; i < n / 2; i++) out.push(match(5000 + out.length, "champions-league", `League Stage - ${r + 1}`, at, line[i], line[n - 1 - i], at < NOW));
  }
  return [match(4000, "champions-league", "Play-offs", Date.parse("2026-08-25T19:00:00Z"), 9001, 8888, true), ...out];
}
const SEASON = [...premierLeague(), ...championsLeague()];

// The bucket: the index and a file per team. `edit` changes the matches, `over` replaces a file.
function bucket(matches = SEASON, { over = {}, season = 2026 } = {}) {
  const ids = [...new Set([...PL_IDS, ...CL_IDS])];
  return async (url) => {
    if (!url.startsWith(LIVE_BASE)) return { ok: false, status: 404 };
    const path = url.slice(LIVE_BASE.length);
    if (path in over) return over[path];
    if (path === "teams/index.json") return { ok: true, json: { schema: "archv-teams/1", season, clubs: [{ key: "women", teams: [{ id: 4898, women: true }] }, ...ids.map((id) => ({ key: `team-${id}`, teams: [{ id, women: false }] }))] } };
    const id = Number(/^teams\/(\d+)\.json$/.exec(path)?.[1]);
    if (!ids.includes(id)) return { ok: false, status: 404 };
    return { ok: true, json: { schema: "archv-team/1", matches: matches.filter((m) => m.home.id === id || m.away.id === id) } };
  };
}
const quiet = async (fn) => { const log = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = log; } };
const run = (get, env = {}) => quiet(() => football.run({ get, today: TODAY, nowMs: NOW, env }));
const ids = (r) => r.blocks.map((b) => b.id);

test("without a key all four football blocks come from the live-scores files", async () => {
  const r = await run(bucket());
  assert.equal(r.provider, "API-Football");
  assert.deepEqual([ids(r), r.failed], [["pl-table", "ucl-table", "mu-next", "mu-results"], {}]);
  for (const b of r.blocks) {
    const ok = sanitiseBlock(fresh(b, { today: TODAY, fetchedAt: `${TODAY}T10:20:00.000Z` }));
    assert.equal(ok.source.name, "API-Football", `${b.id} keeps its credit through the schema`);
    assert.equal(ok.source.url, "https://www.api-football.com/");
  }
  const [pl, cl, next, last] = r.blocks;
  assert.equal(pl.rows.length, 20);
  assert.ok(pl.rows.every((x) => x.cells.p === 18 && !("_w" in x) && !("_off" in x)));
  assert.deepEqual(pl.rows.filter((x) => x.highlight).map((x) => [x.name, x.short]), [["Manchester United FC", "Man Utd"]]);
  assert.equal(pl.rows.find((x) => x.short === "Spurs").name, "Tottenham Hotspur FC");
  assert.deepEqual([cl.rows.length, cl.throughLabel, cl.compactRows], [36, "After matchday 6", 8]);
  assert.ok(cl.rows.some((x) => x.name === "Club 9000"), "a club with no name here shows API-Football's");
  assert.equal(next.rows.length, 3);
  assert.deepEqual(next.rows.map((m) => m.date), ["2026-12-19", "2026-12-26", "2027-01-02"]);
  assert.match(next.rows[0].kickoff, /^2026-12-19T14:00:00Z$/);
  assert.equal(next.rows[0].round, "Matchday 19");
  assert.deepEqual(last.rows.map((m) => m.date), ["2026-12-12", "2026-12-05", "2026-11-28"]);
  assert.ok(last.rows.every((m) => [m.home, m.away].includes("Man Utd") && Number.isInteger(m.homeScore)));
});

test("the table adds up: every result counted once", () => {
  const { rows } = standings(SEASON, "premier-league", OPTS);
  const sum = (f) => rows.reduce((n, r) => n + f(r), 0);
  assert.equal(sum((r) => r.cells.p), 360);
  assert.equal(sum((r) => r.cells.gd), 0);
  const draws = sum((r) => r._d);
  assert.equal(sum((r) => r.cells.pts), 180 * 3 - draws / 2);
  assert.ok(rows.every((r, i) => i === 0 || r.cells.pts <= rows[i - 1].cells.pts));
});

test("clubs level on points and goal difference: goals scored, then for UEFA away goals", () => {
  const blank = SEASON.map((m) => ({ ...m, status: { ...m.status, code: "PST", finished: false } }));
  const play = (key, results) => {
    const list = structuredClone(blank).filter((m) => m.competition.key === key && !/Play-offs/.test(m.competition.round));
    for (const [id, h, a] of results) Object.assign(list.find((m) => m.id === id), { status: { code: "FT", finished: true }, home: side(list.find((m) => m.id === id).home.id, h), away: side(list.find((m) => m.id === id).away.id, a) });
    return standings(list, key, OPTS).rows;
  };
  const [x, y] = blank.filter((m) => m.competition.key === "champions-league" && /- 1$/.test(m.competition.round)).slice(1, 3);
  // Both 2-1 winners, one at home and one away: same points, difference and goals.
  const rows = play("champions-league", [[x.id, 2, 1], [y.id, 1, 2]]);
  assert.deepEqual(rows.slice(0, 2).map((r) => r.cells.pos), [1, 2]);
  assert.equal(rows[0].name, `Club ${y.away.id}`, "two away goals come first");
  const more = play("champions-league", [[x.id, 3, 2], [y.id, 1, 2]]);
  assert.equal(more[1].name, `Club ${y.away.id}`, "three goals beat two away goals");
});

test("a points deduction entered by hand moves the club and passes the sanity check", async () => {
  const first = standings(SEASON, "premier-league", OPTS).rows[0];
  const id = PL_IDS.find((i) => standings(SEASON, "premier-league", { ...OPTS, deductions: { 2026: { [i]: 60 } } }).rows.at(-1).name === first.name);
  const rows = standings(SEASON, "premier-league", { ...OPTS, deductions: { 2026: { [id]: 60 } } }).rows;
  assert.equal(rows.at(-1).cells.pts, first.cells.pts - 60);
  assert.equal(football.sanityTable(rows), null);
  assert.deepEqual(standings(SEASON, "premier-league", { ...OPTS, deductions: { 2025: { [id]: 60 } } }).rows[0], first, "another season's does not count");
});

test("files that stopped moving are refused; a postponed or suspended match is not that", async () => {
  const last = SEASON.filter((m) => m.competition.key === "premier-league" && m.status.finished).at(-1);
  const withCode = (code) => SEASON.map((m) => (m.id === last.id ? { ...m, status: { ...m.status, code, finished: false } } : m));
  for (const code of ["NS", "2H"]) assert.deepEqual(standings(withCode(code), "premier-league", OPTS), { failed: "source-stale" });
  for (const code of ["PST", "SUSP", "ABD", "CANC"]) assert.equal(standings(withCode(code), "premier-league", OPTS).rows.length, 20);
  assert.ok(standings(withCode("2H"), "premier-league", { ...OPTS, nowMs: Date.parse(last.kickoff) + 2 * 3_600_000 }).rows, "a match in play now is fine");
  assert.equal((await run(bucket(withCode("NS")))).provider, "none", "falls through to openfootball, which this bucket does not have");
});

test("a listing that lost matches, a missing score, another season or a failed file is not used", async () => {
  assert.deepEqual(standings(SEASON.slice(1), "premier-league", OPTS), { failed: "fixtures 379 != 380" });
  const noScore = SEASON.map((m, i) => (i === 0 ? { ...m, home: side(m.home.id, null) } : m));
  assert.deepEqual(standings(noScore, "premier-league", OPTS), { failed: "score-missing" });
  assert.deepEqual(await readLive(bucket(SEASON, { season: 2025 }), 2026), { failed: "other-season" });
  assert.deepEqual(await readLive(bucket(SEASON, { over: { "teams/42.json": { ok: false, status: 503 } } }), 2026), { failed: "fetch-failed:503" });
  assert.deepEqual(await readLive(bucket(SEASON, { over: { "teams/42.json": { ok: true, json: { schema: "other/1" } } } }), 2026), { failed: "parse-error" });
  for (const bad of [null, {}, { schema: "archv-teams/1", season: 2026 }]) {
    const r = await run(bucket(SEASON, { over: { "teams/index.json": { ok: true, json: bad } } })).catch((e) => e);
    assert.equal(r.provider ?? "threw", "none", JSON.stringify(bad));
  }
});

test("a broken Champions League listing holds that table only; before the draw there is none", async () => {
  const short = await run(bucket(SEASON.filter((m) => m.id !== 5001)));
  assert.deepEqual([ids(short), short.failed], [["pl-table", "mu-next", "mu-results"], { "ucl-table": "fixtures 143 != 144" }]);
  const undrawn = await run(bucket(SEASON.filter((m) => m.competition.key === "premier-league")));
  assert.deepEqual(undrawn.failed, { "ucl-table": "no-league-phase" });
});

test("with a key football-data.org still comes first, and the live files stand in when it fails", async () => {
  const r = await run(bucket(), { FOOTBALL_DATA_TOKEN: "test-token" });
  assert.equal(r.provider, "API-Football");
  assert.deepEqual(r.failed, {}, "the Champions League table too");
});

test("rounds and kickoff times read the way the tables have always shown them", () => {
  const r = (key, round) => roundOf({ key, round });
  assert.deepEqual(["Regular Season - 19", "League Stage - 7", "Round of 32", "Round of 16", "Quarter-finals", "Final", null].map((x) => r("x", x)),
    ["Matchday 19", "League phase, matchday 7", "Knockout play-off", "Round of 16", "Quarter-final", "Final", null]);
  const ours = SEASON.filter((m) => [m.home.id, m.away.id].includes(UNITED_ID));
  const tbd = ours.map((m) => (m.status.finished ? m : { ...m, status: { ...m.status, code: "TBD" } }));
  assert.equal(united(tbd, { today: TODAY, nowMs: NOW }).next[0].kickoff, null, "no time yet");
});
