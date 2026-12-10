// Hockey, the Question Desk (founder, 10 Dec 2026). The NHL and the PWHL: the questions fans are
// asking, each answered on its own page at /hockey/questions/<date>/<slug>/.
// status 'verified' = filed and checked against its named sources.
// The daily engine (../scripts/archv-site-commit.mjs, key `hockey`) prepends new entries
// after the anchor line below; keep that line byte-stable. Shares the DayEntry shape with
// football so the build scripts and feed treat every sport identically. Starts empty by design.
import type { DayEntry } from './worldCupDays';

export const hockeyDays: DayEntry[] = [
];
