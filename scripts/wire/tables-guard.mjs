/* tables-guard.mjs: the checks between fetch-tables.mjs and a commit, for the scheduled run in
   .github/workflows/tables.yml. fetch-tables already holds the last good block when a source
   fails its own checks. This adds what an unattended run needs on top:
   - a block that main has and the new file lost, or that came back with no rows, is put back held;
   - a block that is already fresh today on main is never replaced by a held copy of itself;
   - fixtures from a backup source that is out of date do not replace the main source's for the
     three days a held block stays visible (openfootball misses matches moved for television);
   - invisible characters are stripped from every string;
   - the run says plainly whether anything is worth committing and whether every table refreshed.

   node scripts/wire/tables-guard.mjs --needed FILE
        Is a run needed? No when every required block in FILE is already fresh today.
   node scripts/wire/tables-guard.mjs --prev FILE --next FILE --out FILE
        Check --next against --prev and write the file to publish. With --as-fetched, `healthy`
        and the summary judge what this run fetched, not what main already had: that is what a
        pull request or a manual run is there to show.
   Both print key=value lines, and append them to $GITHUB_OUTPUT when it is set. Exit 0 unless the
   arguments or files are unreadable: a source that did not answer is `healthy=false`, and the
   workflow turns that into a failed run after the good tables are out. */
import { readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { parseArgs, isMain } from "./lib/args.mjs";
import { dateInZone } from "./lib/time.mjs";
import { SOURCES, sanitiseTables } from "./lib/schema.mjs";
import { hold } from "./tables/common.mjs";

// The blocks a healthy day refreshes. F1 and basketball are off until they have a permission and a key.
export const REQUIRED = {
  football: ["pl-table", "ucl-table", "mu-next", "mu-results"],
  nfl: ["nfl-standings", "nfl-week", "nfl-results"],
};

const INVISIBLE = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g;
export const clean = (v) => (typeof v === "string" ? v.replace(INVISIBLE, "")
  : Array.isArray(v) ? v.map(clean)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v);

// A block can be held because the season has nothing to show yet. That is not a failure, and must
// not send a failure email every morning of the summer.
export function seasonal(id, reason, today) {
  const m = +today.slice(5, 7);
  if (id === "ucl-table") return reason === "no-league-phase";
  if (id === "mu-results") return reason === "no-results" && (m === 7 || m === 8);
  // nflverse lists a new season's 272 games in May. The old ones stop counting on 1 March.
  if (id.startsWith("nfl-") && /^regular-season rows \d+ != 272$/.test(reason || "")) return m >= 3 && m <= 5;
  // No week is complete until mid-September, so there are no results to fetch.
  if (id === "nfl-results") return reason === "not-refreshed" && m >= 5 && m <= 9;
  return false;
}

const blocksOf = (t, sport) => t.sports[sport]?.blocks || [];
const isFresh = (b, today) => b?.status === "fresh" && b.asOf === today;

export function problems(tables, today) {
  const out = [];
  for (const [sport, ids] of Object.entries(REQUIRED)) {
    for (const id of ids) {
      const b = blocksOf(tables, sport).find((x) => x.id === id);
      if (isFresh(b, today) || (b && seasonal(id, b.heldReason, today))) continue;
      out.push({ id, reason: b ? b.heldReason || "not-refreshed" : "missing", lastFresh: b ? b.lastFreshAsOf || b.asOf : null });
    }
  }
  return out;
}

const BACKUP = "openfootball", HELD_VISIBLE_DAYS = 3;
const fromBackup = (b) => b?.source?.name === BACKUP;
const emptied = (b) => (b.kind === "standings" || b.kind === "results") && b.rows.length === 0;

export function guard(prev, next, today) {
  const sports = {};
  for (const sport of new Set([...Object.keys(prev.sports), ...Object.keys(next.sports)])) {
    const before = new Map(blocksOf(prev, sport).map((b) => [b.id, b]));
    const staleBackup = blocksOf(next, sport).some((b) => b.heldReason === "source-stale");
    const blocks = blocksOf(next, sport).flatMap((b) => {
      const old = before.get(b.id);
      before.delete(b.id);
      if (emptied(b)) return old && !emptied(old) ? [isFresh(old, today) ? old : hold(old, "came-back-empty", today)] : [];
      if (isFresh(old, today) && (b.status === "held" || (fromBackup(b) && !fromBackup(old)))) return [old];
      if (staleBackup && b.status === "fresh" && fromBackup(b) && old && !fromBackup(old)) {
        const kept = hold(old, "source-stale", today);
        if (kept.heldDays <= HELD_VISIBLE_DAYS) return [kept];
      }
      return [b];
    });
    for (const old of before.values()) blocks.push(isFresh(old, today) ? old : hold(old, "lost-in-fetch", today));
    if (blocks.length) sports[sport] = { blocks };
  }
  return { version: 1, updatedAt: next.updatedAt, sports };
}

// Worth a commit when something other than the fetch time moved.
const comparable = (t) => JSON.stringify(t.sports, (k, v) => (k === "fetchedAt" ? undefined : v));
export const changed = (a, b) => comparable(a) !== comparable(b);

/* ---------- the run's summary page ---------- */
const WHY = (r) => ({ "no-token": "the live-scores files could not be read", "source-stale": "the live-scores files could not be used and the backup source is out of date", network: "no answer" }[r] || r);

export function summary(tables, today, { title = "Tables" } = {}) {
  const lines = [`## ${title}, ${today}`, "", "| Table | Status | Last refreshed | Source |", "| --- | --- | --- | --- |"];
  for (const s of Object.values(tables.sports)) for (const b of s.blocks) lines.push(`| ${b.title} | ${b.status === "fresh" ? "fresh" : `held: ${WHY(b.heldReason)}`} | ${b.lastFreshAsOf || b.asOf} | ${b.source?.name ?? ""} |`);
  for (const s of Object.values(tables.sports)) for (const b of s.blocks.filter((x) => x.kind === "standings")) {
    lines.push("", `<details><summary>${b.title} (${b.status}, ${b.asOf})</summary>`, "", `| ${b.columns.map((c) => c.label).join(" | ")} |`, `|${b.columns.map(() => " --- ").join("|")}|`);
    for (const r of b.rows) lines.push(`| ${b.columns.map((c) => (c.key === "team" ? r.name : r.cells?.[c.key] ?? "")).join(" | ")} |`);
    lines.push("", "</details>");
  }
  return lines.join("\n") + "\n";
}

if (isMain(import.meta.url)) {
  const args = parseArgs();
  const load = (p) => sanitiseTables(JSON.parse(readFileSync(p, "utf8")));
  const today = dateInZone(args.now ? Date.parse(args.now) : Date.now(), SOURCES.editionTimeZone);
  const emit = (o) => {
    const text = Object.entries(o).map(([k, v]) => `${k}=${v}\n`).join("");
    process.stdout.write(text);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, text);
  };
  if (args.needed) {
    emit({ needed: problems(load(args.needed), today).length > 0 });
  } else {
    const prev = load(args.prev);
    const next = clean(load(args.next));
    const result = guard(prev, next, today);
    const judged = args["as-fetched"] ? next : result;
    const bad = problems(judged, today);
    writeFileSync(args.out, JSON.stringify(result, null, 2) + "\n");
    for (const p of bad) console.log(`::error title=Table not refreshed::${p.id}: ${WHY(p.reason)}. Readers keep the last good one (${p.lastFresh ?? "none"}).`);
    const report = summary(judged, today);
    console.log(report);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
    emit({ publish: changed(prev, result), healthy: bad.length === 0 });
  }
}
