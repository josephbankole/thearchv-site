import { test } from "node:test";
import assert from "node:assert/strict";
import { guard, problems, changed, clean, seasonal, summary, REQUIRED } from "../tables-guard.mjs";

const TODAY = "2027-01-02", YESTERDAY = "2027-01-01";
const KIND = { "pl-table": "standings", "ucl-table": "standings", "mu-next": "fixtures", "mu-results": "results", "nfl-standings": "standings", "nfl-week": "fixtures", "nfl-results": "results" };
const block = (id, asOf, over = {}) => ({
  id, kind: KIND[id], title: id, asOf, fetchedAt: `${asOf}T10:00:00.000Z`, status: "fresh", heldReason: null, heldDays: 0, lastFreshAsOf: asOf,
  columns: [{ key: "team", label: "Team" }, { key: "pts", label: "Pts" }], rows: [{ name: "Arsenal FC", cells: { pts: 41 } }], ...over,
});
const tables = (asOf, over = {}) => ({
  version: 1, updatedAt: `${asOf}T10:00:00.000Z`,
  sports: Object.fromEntries(Object.entries(REQUIRED).map(([s, ids]) => [s, { blocks: ids.filter((id) => over[id] !== null).map((id) => block(id, asOf, over[id])) }])),
});
const find = (t, id) => Object.values(t.sports).flatMap((s) => s.blocks).find((b) => b.id === id);

test("a good fetch goes through whole, and is worth a commit", () => {
  const prev = tables(YESTERDAY), next = tables(TODAY);
  const out = guard(prev, next, TODAY);
  assert.deepEqual(out, next);
  assert.deepEqual(problems(out, TODAY), []);
  assert.equal(changed(prev, out), true);
});

test("an empty table never replaces a good one", () => {
  const out = guard(tables(YESTERDAY), tables(TODAY, { "pl-table": { rows: [] }, "nfl-results": { rows: [] } }), TODAY);
  for (const id of ["pl-table", "nfl-results"]) {
    const b = find(out, id);
    assert.equal(b.rows.length, 1);
    assert.equal(b.status, "held");
    assert.equal(b.heldReason, "came-back-empty");
    assert.equal(b.asOf, YESTERDAY);
    assert.equal(b.heldDays, 1);
  }
  assert.deepEqual(problems(out, TODAY).map((p) => p.id), ["pl-table", "nfl-results"]);
});

test("no fixtures is a real answer, not an empty table", () => {
  const out = guard(tables(YESTERDAY), tables(TODAY, { "mu-next": { rows: [] } }), TODAY);
  assert.equal(find(out, "mu-next").status, "fresh");
  assert.deepEqual(problems(out, TODAY), []);
});

test("a table or a whole sport the fetch lost is put back, held", () => {
  const next = tables(TODAY, { "ucl-table": null });
  delete next.sports.nfl;
  const out = guard(tables(YESTERDAY), next, TODAY);
  assert.deepEqual(Object.keys(out.sports).sort(), ["football", "nfl"]);
  assert.equal(find(out, "ucl-table").heldReason, "lost-in-fetch");
  assert.deepEqual(problems(out, TODAY).map((p) => p.id), ["ucl-table", "nfl-standings", "nfl-week", "nfl-results"]);
});

test("a table already fresh today is not replaced by a held copy, an empty one or none", () => {
  const prev = tables(TODAY);
  const next = tables(TODAY, { "pl-table": { status: "held", heldReason: "network" }, "mu-results": { rows: [] }, "ucl-table": null });
  const out = guard(prev, next, TODAY);
  for (const id of ["pl-table", "mu-results", "ucl-table"]) assert.equal(find(out, id).status, "fresh");
  assert.deepEqual(problems(out, TODAY), []);
});

test("a source that failed is named with its reason and last good day", () => {
  const held = { status: "held", heldReason: "source-stale", asOf: YESTERDAY, lastFreshAsOf: YESTERDAY };
  const out = guard(tables(YESTERDAY), tables(TODAY, { "pl-table": held }), TODAY);
  assert.deepEqual(problems(out, TODAY), [{ id: "pl-table", reason: "source-stale", lastFresh: YESTERDAY }]);
  assert.match(summary(out, TODAY), /\| pl-table \| held: .*out of date \| 2027-01-01 \|/);
});

test("fixtures from an out-of-date backup do not replace the main source's until a held block would hide", () => {
  const main = { name: "football-data.org" }, backup = { name: "openfootball" };
  const next = tables(TODAY, { "mu-next": { source: backup }, "pl-table": { status: "held", heldReason: "source-stale", asOf: YESTERDAY, lastFreshAsOf: YESTERDAY } });
  const from = (asOf) => find(guard(tables(asOf, { "mu-next": { source: main } }), next, TODAY), "mu-next");
  assert.deepEqual([from(TODAY).source, from(TODAY).status], [main, "fresh"]);
  assert.deepEqual([from(YESTERDAY).source, from(YESTERDAY).status], [main, "held"]);
  assert.deepEqual([from("2026-12-28").source, from("2026-12-28").status], [backup, "fresh"]);
  // A backup that is up to date is good enough the next day.
  assert.deepEqual(find(guard(tables(YESTERDAY, { "mu-next": { source: main } }), tables(TODAY, { "mu-next": { source: backup } }), TODAY), "mu-next").source, backup);
});

test("a table marked fresh on an older day still needs a run", () => {
  assert.equal(problems(tables(YESTERDAY), TODAY).length, 7);
});

test("only the fetch time moved: nothing to commit", () => {
  const a = tables(TODAY), b = structuredClone(a);
  b.updatedAt = `${TODAY}T17:00:00.000Z`;
  for (const s of Object.values(b.sports)) for (const x of s.blocks) x.fetchedAt = b.updatedAt;
  assert.equal(changed(a, b), false);
  find(b, "pl-table").rows[0].cells.pts = 44;
  assert.equal(changed(a, b), true);
});

test("the off season does not count as a failure, the same reason in season does", () => {
  const rows = "regular-season rows 0 != 272";
  for (const [id, reason, off, on] of [
    ["nfl-standings", rows, "2027-04-10", "2027-10-10"],
    ["nfl-results", "not-refreshed", "2027-09-05", "2027-11-05"],
    ["mu-results", "no-results", "2027-08-01", "2027-10-01"],
  ]) {
    assert.equal(seasonal(id, reason, off), true, `${id} off season`);
    assert.equal(seasonal(id, reason, on), false, `${id} in season`);
  }
  assert.equal(seasonal("ucl-table", "no-league-phase", "2027-07-20"), true);
  assert.equal(seasonal("pl-table", "network", "2027-07-20"), false);
});

test("invisible characters are stripped, accents and spaces are not", () => {
  assert.deepEqual(clean({ a: "Ars\u200benal\u0007", b: ["\ufeffBayern München 1\u20130"], n: 3, z: null }), { a: "Arsenal", b: ["Bayern München 1\u20130"], n: 3, z: null });
});
