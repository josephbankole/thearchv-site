// Day lane dates (site-build-7): every entry date is a real YYYY-MM-DD day and unique in its lane,
// because the date is the page's folder name and URL.
import { test } from "node:test";
import assert from "node:assert/strict";
import { assertLaneDates, loadDayData } from "../shared/day-data.mjs";

test("well-formed, unique dates pass", () => {
  assert.doesNotThrow(() => assertLaneDates("transferDays", [{ date: "2026-11-15" }, { date: "2026-11-14" }]));
});

test("a duplicate date in one lane throws and names the lane and date", () => {
  assert.throws(
    () => assertLaneDates("transferDays", [{ date: "2026-11-15" }, { date: "2026-11-15" }]),
    /transferDays: two entries share the date 2026-11-15/,
  );
});

test("a sport lane may hold several slugged entries on one date, unique by slug (D-2026-12-03a)", () => {
  const day = [{ date: "2026-12-04", slug: "a-b" }, { date: "2026-12-04", slug: "c" }, { date: "2026-12-04" }];
  assert.doesNotThrow(() => assertLaneDates("baseballDays", day, { slugs: true }));
  assert.throws(
    () => assertLaneDates("baseballDays", [{ date: "2026-12-04", slug: "a" }, { date: "2026-12-04", slug: "a" }], { slugs: true }),
    /baseballDays: two entries on 2026-12-04 share the slug a/,
  );
  for (const slug of ["A", "a--b", "-a", "a/b", "..", "a b", ""]) {
    assert.throws(() => assertLaneDates("baseballDays", [{ date: "2026-12-04", slug }], { slugs: true }), /slug/, slug);
  }
  assert.throws(() => assertLaneDates("transferDays", [{ date: "2026-12-04", slug: "a" }]), /only the sport lanes/);
});

test("a date that is not a calendar day throws", () => {
  for (const date of ["2026-11-15/../../x", "../2026-11-15", "2026-02-30", "2026-1-5", "", undefined, 20261115]) {
    assert.throws(() => assertLaneDates("leaguesDays", [{ date }]), /leaguesDays: entry date/, String(date));
  }
});

test("the committed day data passes", async () => {
  await assert.doesNotReject(loadDayData());
});

test("combat and hockey are sport lanes: slugged, and empty until their desks file (10 Dec 2026)", async () => {
  const data = await loadDayData();
  for (const [name, key] of [["combatDays", "combat"], ["hockeyDays", "hockey"]]) {
    assert.ok(Array.isArray(data[name]), `${name} is not loaded`);
    assert.ok(Array.isArray(data.sportDays?.[key]), `${key} is not in sportDays`);
    assert.doesNotThrow(() => assertLaneDates(name, [{ date: "2026-12-10", slug: "a" }, { date: "2026-12-10", slug: "b" }], { slugs: true }));
  }
});
