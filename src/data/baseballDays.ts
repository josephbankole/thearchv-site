// Baseball, the Question Desk (founder, D-2026-12-03a). Major League Baseball questions, up to
// three answered a day, each on its own page at /baseball/questions/<date>/<slug>/.
// status 'verified' = filed and checked against its named sources.
// The daily engine (../scripts/archv-site-commit.mjs, key `baseball`) prepends new entries
// after the anchor line below; keep that line byte-stable. Shares the DayEntry shape with
// football so the build scripts and feed treat every sport identically. Starts empty by design.
import type { DayEntry } from './worldCupDays';

export const baseballDays: DayEntry[] = [
  {
    date: "2026-12-04",
    slug: "mlb-lockout-2026-explained",
    day: "Friday",
    headline: "What is the 2026 MLB lockout, and what does it stop?",
    dek: "MLB locked out its players on December 2, 2026 over the owners' push for a salary cap, freezing all signings, trades and 40-man roster moves until a new deal is reached.",
    body: "Major League Baseball locked out its players at 12:01 a.m. ET on Wednesday, December 2, 2026, one minute after its collective bargaining agreement with the Major League Baseball Players Association expired at 11:59 p.m. on Tuesday, December 1. The two sides are split over a salary cap, which baseball's players have never agreed to.\n\nA lockout is called by the owners, where a strike would come from the union, and US federal labour law allows either once the agreement lapses. Commissioner Rob Manfred announced it in a letter on Tuesday evening, writing that the step gave the sides \"the best opportunity to resolve our differences during the offseason and avoid a repeat of 1994.\"\n\nEvery major-league transaction is frozen, including free-agent signings, trades and moves on 40-man rosters. Locked-out players cannot use team facilities, and free agents who had not signed by Tuesday night have to wait for a new deal before they can sign anywhere.\n\nThe owners want a hard cap and a payroll floor, and point to the NFL, NBA and NHL, where player pay has grown faster than baseball's over the last decade. Their offer leaves 2027 uncapped, then sets a ceiling of $258.2 million and a floor of $180.2 million from 2028. To make it easier to swallow, MLB has offered free agency a year early to players aged 30 with five years of major-league service. The union has rejected every proposal that includes a cap, and said in a statement that the league is \"holding the game and the fans hostage in their desire for a salary cap.\"\n\nThe last time owners pushed for a cap, in 1994, the players went on strike and that year's World Series was cancelled. The most recent lockout, over the 2021-22 winter, ended in time to save a full 162-game season. Manfred speaks for the owners, as he did then. Bruce Meyer, the union's interim executive director, leads for the players after Tony Clark resigned earlier this year; it is Meyer's first negotiation as the union's top official.\n\nFor the Toronto Blue Jays the freeze works the same way it does for the other 29 clubs. The front office cannot sign a free agent or make a trade, and the players cannot use the club's facilities, until a new agreement is reached.\n\nNo regular-season games have been lost. MLB.com notes that games are only at risk if the stalemate runs into spring training and the 2027 schedule, and the league says starting 2027 on time is a priority. ESPN's Jesse Rogers reported that the lockout is expected to last until at least early March, when missed regular-season games would start to cost both sides money.\n\nSources: ESPN, MLB.com, CBC Sports",
    status: "verified",
    publishedAt: "2026-12-04T07:12:10-05:00",
    index: "index",
    photo: {"src":"/photos/baseball-2026-12-04-mlb-lockout-rogers-centre.webp","square":"/photos/sq/baseball-2026-12-04-mlb-lockout-rogers-centre.webp","alt":"The Toronto Blue Jays in the field against the Texas Rangers at Rogers Centre in Toronto, photographed August 16, 2025","width":960,"height":1200,"licence":{"name":"CC BY-SA 4.0","url":"https://creativecommons.org/licenses/by-sa/4.0","source":"https://commons.wikimedia.org/wiki/File:Rogers_Centre_August_16_2025.jpg","attribution":"Adam Bishop"}},
    seoTitle: "MLB lockout 2026 explained: what it stops and why",
    sources: [{"outlet":"ESPN","url":"https://www.espn.com/mlb/story/_/id/50647854/2026-mlb-lockout-deadline-faq-salary-cap","published":"2026-12-02"},{"outlet":"MLB.com","url":"https://www.mlb.com/news/why-is-there-a-lockout-in-mlb-2026-27","published":"2026-12-02"},{"outlet":"CBC Sports","url":"https://www.cbc.ca/sports/major-league-baseball-cba-explainer-toronto-9.7444426","published":"2026-12-02"}],
    tier: "confirmed",
  },
];
