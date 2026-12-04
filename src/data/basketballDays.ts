// Basketball, the Question Desk. One lane covering the NBA and the WNBA equally: one answered
// question a week, filed on Mondays, alternating between the two leagues. status 'verified' =
// filed and checked against two independent named sources.
// The daily engine (../scripts/archv-site-commit.mjs, key `basketball`) prepends new entries
// after the anchor line below; keep that line byte-stable. Shares the DayEntry shape with
// football so the build scripts and feed treat every sport identically. Starts empty by design:
// the desk opened on 2026-09-11 (founder order).
import type { DayEntry } from './worldCupDays';

export const basketballDays: DayEntry[] = [
  {
    date: "2026-12-04",
    slug: "kings-fire-doug-christie-mike-woodson-interim",
    day: "Friday",
    headline: "Why did the Sacramento Kings fire Doug Christie?",
    dek: "The Kings fired Doug Christie on 3 December with the team 2-19, the worst record in the NBA, and made associate head coach Mike Woodson interim head coach.",
    body: "The Sacramento Kings fired head coach Doug Christie on Thursday 3 December 2026, with the team 2-19 and bottom of the NBA, and named associate head coach Mike Woodson interim head coach. General manager Scott Perry announced the change in a team statement.\n\nPerry explained it at a news conference later that day. He accepted that the roster is in the early stages of a rebuild, ESPN reported, but added: \"I don't think we're a 2-19 team, either.\"\n\nChristie, a former Kings player, took over on an interim basis in December 2024 after the Kings fired Mike Brown. He was given the job outright in May 2025. The team statement puts his record across both spells at 51-103. ESPN's breakdown of that figure is 27-24 as interim, 22-60 last season and 2-19 this one.\n\nPerry told ESPN over the summer that he expected the team to win more than last season's 22 games. Instead the Kings have had losing runs of six, eight and five games this season. ESPN's Shams Charania also reported that guard Malik Monk refused to enter a game when Christie asked him earlier in the week, and that the club fined him.\n\nWoodson is in his second season on the Sacramento staff. He coached the Atlanta Hawks from 2004 to 2010 and the New York Knicks from 2012 to 2014, going 315-365 over 680 regular-season games, then coached Indiana University, his alma mater, from 2021 to 2025, according to the Kings.\n\nPerry plans a wider search after the season, and Charania reported that Tom Thibodeau, the two-time Coach of the Year whom the Knicks fired after the 2025 season, is expected to be a strong candidate. Perry also said the next coach will be chosen around rookie guard Darius Acuff Jr., calling that \"our top priority\".\n\nWoodson's first game in charge is on Sunday 6 December, away to the Denver Nuggets.\n\nSources: Sacramento Kings, ESPN",
    status: "verified",
    publishedAt: "2026-12-04T07:39:58-05:00",
    index: "index",
    photo: {"src":"/photos/basketball-2026-12-04-kings-fire-doug-christie.webp","square":"/photos/sq/basketball-2026-12-04-kings-fire-doug-christie.webp","alt":"Golden 1 Center, home arena of the Sacramento Kings, from the air, photographed 2026","width":960,"height":1200,"licence":{"name":"CC BY 4.0","url":"https://creativecommons.org/licenses/by/4.0","source":"https://commons.wikimedia.org/wiki/File:Golden_1_Center_aerial_view.jpg","attribution":"Quintin Soloviev"}},
    seoTitle: "Kings fire Doug Christie after 2-19 start, Woodson interim",
    sources: [{"outlet":"Sacramento Kings","url":"https://www.nba.com/kings/news/doug-christie-relieved-as-kings-head-coach","published":"2026-12-03"},{"outlet":"ESPN","url":"https://www.espn.com/nba/story/_/id/50676360/sources-kings-fire-doug-christie-2-19-start-season","published":"2026-12-03"}],
    tier: "confirmed",
  },
  {
    date: "2026-09-21",
    day: "Monday",
    headline: "Why are the Golden State Valkyries second in the WNBA?",
    dek: "Golden State are 31-11 and second in the league on the best defensive rating in the WNBA, and have reached the playoffs in both their seasons.",
    body: "The Golden State Valkyries are 31-11 and second in the WNBA, behind the Minnesota Lynx on 32-10 in the standings ESPN carried on 21 September, and they have got there on the best defence in the league.\n\nThe Boston Globe reported that the Valkyries hold the best defensive rating in the WNBA and concede 76.3 points a game. In 33 of 37 games, opponents finished below their season scoring average. The same report had Golden State holding Minnesota to 66 points in August, the Lynx's lowest of the season.\n\nGolden State clinched a playoff place for the second season running by beating the Dallas Wings 78-70. ESPN reported that this made them the fourth franchise to reach the postseason in each of its first two seasons, and the first expansion team to do it.\n\nNBC Sports Bay Area reported that the Valkyries went 23-21 and finished eighth in 2025, the first expansion team in WNBA history to make the playoffs in its first year, and that head coach Natalie Nakase was named Coach of the Year.\n\nESPN has the regular season ending on Thursday 24 September and the playoffs starting on Sunday 27 September, with a best-of-3 first round seeded 1 against 8 down to 4 against 5, and no reseeding after it.\n\nTwo games left. Then the bracket.",
    status: "verified",
    publishedAt: "2026-09-21T05:26:51-04:00",
    seoTitle: "Golden State Valkyries: 31-11, the WNBA's best defence",
  },
];
