// Baseball, the Question Desk (founder, D-2026-12-03a). Major League Baseball questions, up to
// three answered a day, each on its own page at /baseball/questions/<date>/<slug>/.
// status 'verified' = filed and checked against its named sources.
// The daily engine (../scripts/archv-site-commit.mjs, key `baseball`) prepends new entries
// after the anchor line below; keep that line byte-stable. Shares the DayEntry shape with
// football so the build scripts and feed treat every sport identically. Starts empty by design.
import type { DayEntry } from './worldCupDays';

export const baseballDays: DayEntry[] = [
];
