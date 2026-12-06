// Living answers and living story pages (search plan G7, 2026-11-09).
// One URL per recurring question or running transfer saga, served at /answers/<slug>/.
// A dated desk page keeps its URL and its text; it gains a forward link at the top to every story
// listed here that names its date. Nothing is redirected, merged or removed (plan 1.3, D-2026-08-05e).
// Written by hand or by `archv-site-commit.mjs answer <sport> <entry.json>`, which upserts by slug,
// appends a dated changelog line and sets `updated`. `index` follows G1: "index" needs `demand`.
import type { EntryPhoto } from './worldCupDays';

export interface AnswerFollow {
  lane: string;       // a section base, e.g. "/desk/transfer/"
  dates: string[];    // dated pages in that lane this page collects, newest first
}
export interface AnswerLogLine {
  date: string;       // YYYY-MM-DD, Toronto
  note: string;
}
export interface AnswerEntry {
  slug: string;
  sport: string;      // SPORTS key
  kind: "story" | "answer";
  title: string;
  dek: string;
  seoTitle?: string;
  question?: string;  // kind "answer": the question, verbatim
  answer?: string;    // kind "answer": the current answer, paragraphs split by a blank line
  follows?: AnswerFollow[];
  published: string;  // ISO with zone
  updated: string;    // ISO with zone, the page's dateModified
  index?: "index" | "noindex";
  demand?: string;    // G1 evidence for index: a query and its source
  photo?: EntryPhoto; // a real Commons photograph (founder, 3 Dec 2026)
  changelog: AnswerLogLine[];
}

export const answers: AnswerEntry[] = [
  {
    slug: "lewis-hall-manchester-united",
    sport: "football",
    kind: "story",
    title: "Lewis Hall and Manchester United: the whole story",
    dek: "Every Transfer Desk update that named Lewis Hall, in full or as Hall, in its headline or standfirst, newest first. Sixteen pages, from 28 June to 9 September 2026.",
    seoTitle: "Lewis Hall and Manchester United: every update, 2026",
    follows: [{"lane":"/desk/transfer/","dates":["2026-09-09","2026-08-26","2026-08-24","2026-08-17","2026-08-13","2026-08-12","2026-08-11","2026-08-09","2026-08-07","2026-08-06","2026-08-05","2026-08-03","2026-08-01","2026-07-31","2026-07-22","2026-06-28"]}],
    published: "2026-11-09T22:09:32-05:00",
    updated: "2026-11-15T19:00:00-05:00",
    index: "noindex",
    changelog: [{"date":"2026-11-09","note":"Page opened. It collects the 15 dated updates already on the site, none of which moved or changed."},{"date":"2026-11-15","note":"Added the 28 June update, which named him as Hall in its standfirst and was missed when the page opened."}],
    photo: {"src":"/photos/answer-lewis-hall-manchester-united.webp","square":"/photos/sq/answer-lewis-hall-manchester-united.webp","alt":"Lewis Hall playing for Newcastle United against Fulham on 24 May 2026","width":960,"height":1200,"licence":{"name":"CC0 1.0","url":"https://creativecommons.org/publicdomain/zero/1.0","source":"https://commons.wikimedia.org/wiki/File:Lewis_Hall_24052026_(3).jpg","attribution":"Timmy96"}},
  },
  {
    slug: "marcus-rashford-transfer",
    sport: "football",
    kind: "story",
    title: "Marcus Rashford's 2026 transfer story",
    dek: "Every Transfer Desk update that named Marcus Rashford in its headline or standfirst, newest first. Fourteen pages, from 11 June to 7 October 2026.",
    seoTitle: "Marcus Rashford transfer: every update, 2026",
    follows: [{"lane":"/desk/transfer/","dates":["2026-10-07","2026-08-25","2026-08-14","2026-08-04","2026-07-30","2026-07-17","2026-06-23","2026-06-22","2026-06-18","2026-06-17","2026-06-15","2026-06-14","2026-06-12","2026-06-11"]}],
    published: "2026-11-09T22:09:32-05:00",
    updated: "2026-11-09T22:09:32-05:00",
    index: "noindex",
    changelog: [{"date":"2026-11-09","note":"Page opened. It collects the 14 dated updates already on the site, none of which moved or changed."}],
    photo: {"src":"/photos/answer-marcus-rashford-transfer.webp","square":"/photos/sq/answer-marcus-rashford-transfer.webp","alt":"Marcus Rashford playing for England against Panama at the 2026 World Cup on 27 June 2026","width":960,"height":1200,"licence":{"name":"CC BY-SA 4.0","url":"https://creativecommons.org/licenses/by-sa/4.0","source":"https://commons.wikimedia.org/wiki/File:Marcus_Rashford_England_v_Panama_27_June_26-047.jpg","attribution":"Bryan Berlin / WikiPortraits"}},
  },
  {
    slug: "ederson-manchester-united",
    sport: "football",
    kind: "story",
    title: "Ederson and Manchester United: the whole story",
    dek: "Every Transfer Desk update that named Ederson in its headline or standfirst, newest first. Ten pages, from 22 June to 2 August 2026.",
    seoTitle: "Ederson and Manchester United: every update, 2026",
    follows: [{"lane":"/desk/transfer/","dates":["2026-08-02","2026-07-12","2026-07-11","2026-07-01","2026-06-30","2026-06-27","2026-06-26","2026-06-24","2026-06-23","2026-06-22"]}],
    published: "2026-11-09T22:09:32-05:00",
    updated: "2026-11-09T22:09:32-05:00",
    index: "noindex",
    changelog: [{"date":"2026-11-09","note":"Page opened. It collects the 10 dated updates already on the site, none of which moved or changed."}],
    photo: {"src":"/photos/answer-ederson-manchester-united.webp","square":"/photos/sq/answer-ederson-manchester-united.webp","alt":"Ederson in goal for Fenerbahçe on 5 August 2026","width":960,"height":1200,"licence":{"name":"CC BY-SA 4.0","url":"https://creativecommons.org/licenses/by-sa/4.0","source":"https://commons.wikimedia.org/wiki/File:Ederson_Moraes_31_Fenerbah%C3%A7e_20260805_(7)_(cropped).JPG","attribution":"User:Zafer"}},
  },
];
