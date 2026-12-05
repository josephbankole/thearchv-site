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
    date: "2026-12-05",
    slug: "spurs-hawks-reach-2026-nba-cup-semifinals",
    day: "Saturday",
    headline: "Who is in the NBA Cup semifinals after Friday's quarterfinals?",
    dek: "The San Antonio Spurs beat the Dallas Mavericks 129-122 and the Atlanta Hawks beat the Philadelphia 76ers 107-98, and the last two places are decided on Saturday night.",
    body: "The San Antonio Spurs and the Atlanta Hawks are the first two teams into the 2026 NBA Cup semifinals. On Friday 4 December the Spurs won 129-122 away to the Dallas Mavericks behind 40 points from Victor Wembanyama, and the Hawks came from behind to beat the Philadelphia 76ers 107-98 in Atlanta, NBA.com and ESPN reported.\n\nThe Dallas game was sold as Wembanyama against Cooper Flagg, two No. 1 draft picks, and neither man ducked it. Flagg scored 38 points with seven rebounds and eight assists. Daniel Gafford added a career-high 32 and made three 3-pointers; NBA.com noted he had made both of his two career attempts before the night, and ESPN that three was more than he had made in his whole career.\n\nSan Antonio's supporting cast decided it. Dylan Harper scored 31, De'Aaron Fox had a triple-double of 19 points, 10 rebounds and 13 assists, and Stephon Castle hit two 3-pointers in the fourth quarter to stop a Mavericks run, according to both outlets. The Spurs reached the semifinals for the second year running; NBA.com recalled that they lost last season's final to the New York Knicks.\n\nAtlanta's win was slower to arrive. The Hawks trailed by double digits in the second half before their defence took the game over, and Philadelphia scored 16 points in the fourth quarter. Aaron Wiggins scored 18 in that quarter on his own. Jalen Johnson finished with 23 points, nine rebounds and six assists, Nickeil Alexander-Walker added 21, and LeBron James led the 76ers with 28. The Hawks lost Luguentz Dort early with a left shoulder injury, which ESPN described as a contusion.\n\nThe other two quarterfinals are on Saturday 5 December, both on Prime Video: the Boston Celtics at the Detroit Pistons at 7:30 p.m. ET, then the Memphis Grizzlies at the Portland Trail Blazers at 10 p.m. ET. ESPN reported that Detroit has ruled out Cade Cunningham. The Hawks play the Celtics-Pistons winner and the Spurs play the Grizzlies-Trail Blazers winner.\n\nNBA.com says the semifinals are next Tuesday, 8 December, in the home arenas of the higher-seeded teams, while ESPN lists them for 8 and/or 9 December. The final is on Friday 11 December at Hinkle Fieldhouse in Indianapolis.\n\nSources: NBA.com, ESPN",
    status: "verified",
    publishedAt: "2026-12-05T07:40:08-05:00",
    index: "index",
    photo: {"src":"/photos/basketball-2026-12-05-spurs-hawks-nba-cup-semifinals.webp","square":"/photos/sq/basketball-2026-12-05-spurs-hawks-nba-cup-semifinals.webp","alt":"Victor Wembanyama of the San Antonio Spurs dribbling at the 2025 NBA Cup in Las Vegas, December 2025","width":960,"height":1200,"licence":{"name":"CC BY 4.0","url":"https://creativecommons.org/licenses/by/4.0","source":"https://commons.wikimedia.org/wiki/File:Victor_Wembanyama_San_Antonio_Spurs_2025_NBA_Cup.jpg","attribution":"Daiei Onoguchi"}},
    seoTitle: "Spurs and Hawks reach the 2026 NBA Cup semifinals",
    sources: [{"outlet":"NBA.com","url":"https://www.nba.com/news/emirates-nba-cup-2026-live-updates-quarterfinals-december-4","published":"2026-12-05"},{"outlet":"ESPN","url":"https://www.espn.com/nba/story/_/id/49577473/2026-nba-season-tournament-cup-format-highlights-updates","published":"2026-12-05"}],
    tier: "confirmed",
    expires: "2026-12-11",
  },
  {
    date: "2026-12-04",
    slug: "suns-trade-jalen-green-to-pelicans-for-dejounte-murray",
    day: "Friday",
    headline: "What did the Suns and Pelicans get in the Jalen Green and Dejounte Murray trade?",
    dek: "The Phoenix Suns sent Jalen Green to the New Orleans Pelicans for Dejounte Murray, a second-round pick and a second-round pick swap.",
    body: "The Phoenix Suns have traded guard Jalen Green to the New Orleans Pelicans for guard Dejounte Murray, a second-round draft pick and a second-round pick swap. NBA.com reported on 3 December 2026 that the teams had announced the deal, which ESPN's Shams Charania was first to report.\n\nMurray had asked the Pelicans for a trade in November, ESPN reported. He played only nine games for New Orleans this season, averaging 13.4 points, 4.6 rebounds and 4.4 assists, according to NBA.com. He came back last season from a torn Achilles tendon.\n\nGreen arrived in Phoenix from the Houston Rockets as part of the Kevin Durant trade and lasted about a year and a half. In 20 games this season he averaged 13.1 points on 41.8 per cent shooting, per NBA.com. ESPN's Zach Kram wrote that those are career lows for Green in scoring and efficiency, and Green had started every Suns game until Wednesday night.\n\nIn Phoenix, NBA.com reported, Murray is expected to start at point guard next to Devin Booker. Green moves to a New Orleans backcourt that is built around second-year guard Jeremiah Fears. \"Jalen is an immensely talented young player who adds another dimension to our team,\" said Joe Dumars, the Pelicans' executive vice-president of basketball operations, in a team statement.\n\nESPN gave the Suns a B for the trade and the Pelicans a C, which Kram describes as his neutral baseline.\n\nBoth men could debut within two days of each other. The Suns are away to Green's old team, the Houston Rockets, on Sunday 6 December, and the Pelicans host the Golden State Warriors on Monday 7 December.\n\nSources: NBA.com, ESPN",
    status: "verified",
    publishedAt: "2026-12-04T07:40:03-05:00",
    index: "index",
    photo: {"src":"/photos/basketball-2026-12-04-suns-pelicans-green-murray-trade.webp","square":"/photos/sq/basketball-2026-12-04-suns-pelicans-green-murray-trade.webp","alt":"Smoothie King Center, home arena of the New Orleans Pelicans, photographed 2026","width":960,"height":1200,"licence":{"name":"CC BY 4.0","url":"https://creativecommons.org/licenses/by/4.0","source":"https://commons.wikimedia.org/wiki/File:Smoothie_King_Center_(55151708016).jpg","attribution":"ajay_suresh"}},
    seoTitle: "Suns trade Jalen Green to Pelicans for Dejounte Murray",
    sources: [{"outlet":"NBA.com","url":"https://www.nba.com/news/suns-pelicans-jalen-green-dejounte-murray-trade","published":"2026-12-03"},{"outlet":"ESPN","url":"https://www.espn.com/nba/story/_/id/50423627/2026-27-nba-trade-grades-contracts-new-deals-rosters-teams","published":"2026-12-03"}],
    tier: "confirmed",
  },
  {
    date: "2026-12-04",
    slug: "klay-thompson-passes-ray-allen-third-career-3-pointers",
    day: "Friday",
    headline: "Where does Klay Thompson rank on the NBA's all-time 3-pointers list?",
    dek: "Third: Klay Thompson passed Ray Allen with his 2,974th career 3-pointer on 3 December, leaving only Stephen Curry and James Harden ahead of him.",
    body: "Klay Thompson is third on the NBA's all-time list for made 3-pointers. The Miami Heat guard passed Ray Allen on Thursday 3 December 2026, during a 125-121 home win over the Washington Wizards.\n\nHe made it hard on himself first. Thompson missed his first seven 3-point attempts, tied Allen early in the third quarter, then took a handoff from Bam Adebayo and hit from the right wing with 7:16 left in the period. That was his 2,974th career 3-pointer, one more than Allen's 2,973. He finished with 18 points and three 3-pointers as Miami came back from 16 points down.\n\n\"I was a little nervous. I haven't been that nervous in a long time,\" Thompson said in his on-court interview after the game, as reported by ESPN and NBA.com.\n\nOnly two players have made more. Stephen Curry, his former Golden State Warriors teammate, leads with 4,291. James Harden of the Cleveland Cavaliers is second; he passed Allen for that place on 17 November 2024. Allen had been in the top three for nearly 21 years, since he went past Glen Rice on 20 December 2005, and held first place until Curry took it on 14 December 2021.\n\nAllen played for Miami late in his career and hit the 3-pointer that saved the Heat in the 2013 NBA Finals against the San Antonio Spurs. \"To do it in the building that Ray won a championship in,\" Thompson said, \"it's incredible.\"\n\nThompson is in his 14th season. He won four titles in 11 seasons with Golden State, spent two years with the Dallas Mavericks, and signed a two-year deal with Miami after the Mavericks bought out his contract in the summer.\n\nHe needs 26 more for 3,000. The Heat's next game is on Monday 7 December, away to the Indiana Pacers.\n\nSources: ESPN, NBA.com",
    status: "verified",
    publishedAt: "2026-12-04T07:40:01-05:00",
    index: "index",
    photo: {"src":"/photos/basketball-2026-12-04-klay-thompson-passes-ray-allen.webp","square":"/photos/sq/basketball-2026-12-04-klay-thompson-passes-ray-allen.webp","alt":"Kaseya Center in Miami before a Miami Heat game, photographed 2025","width":960,"height":1200,"licence":{"name":"CC BY-SA 4.0","url":"https://creativecommons.org/licenses/by-sa/4.0","source":"https://commons.wikimedia.org/wiki/File:Kaseya_Center_prior_to_a_Miami_Heat_game_during_the_2024-25_season.jpg","attribution":"Gatorfan252525"}},
    seoTitle: "Klay Thompson passes Ray Allen for third in career 3s",
    sources: [{"outlet":"ESPN","url":"https://www.espn.com/nba/story/_/id/50680914/klay-thompson-passes-ray-allen-3rd-career-3-pointers","published":"2026-12-04"},{"outlet":"NBA.com","url":"https://www.nba.com/news/klay-thompson-passes-ray-allen-3-pointers-made","published":"2026-12-04"}],
    tier: "confirmed",
  },
  {
    date: "2026-12-04",
    slug: "kings-fire-doug-christie-mike-woodson-interim",
    day: "Friday",
    headline: "Why did the Sacramento Kings fire Doug Christie?",
    dek: "The Kings fired Doug Christie on 3 December with the team 2-19, the worst record in the NBA, and made associate head coach Mike Woodson interim head coach.",
    body: "The Sacramento Kings fired head coach Doug Christie on Thursday 3 December 2026, with the team 2-19 and bottom of the NBA, and named associate head coach Mike Woodson interim head coach. General manager Scott Perry announced the change in a team statement.\n\nPerry explained it at a news conference later that day. He accepted that the roster is in the early stages of a rebuild, ESPN reported, but added: \"I don't think we're a 2-19 team, either.\"\n\nChristie, a former Kings player, took over on an interim basis in December 2024 after the Kings fired Mike Brown. He was given the job outright in May 2025. The team statement puts his record across both spells at 51-103. ESPN's breakdown of that figure is 27-24 as interim, 22-60 last season and 2-19 this one.\n\nPerry told ESPN over the summer that he expected the team to win more than last season's 22 games. Instead the Kings have had losing runs of six, eight and five games this season. ESPN's Shams Charania also reported that guard Malik Monk refused to enter a game when Christie asked him earlier in the week, and that the club fined him.\n\nWoodson is in his second season on the Sacramento staff. He coached the Atlanta Hawks from 2004 to 2010 and the New York Knicks from 2012 to 2014, going 315-365 over 680 regular-season games, then coached Indiana University, his alma mater, from 2021 to 2025, according to the Kings.\n\nPerry plans a wider search after the season, and Charania reported that Tom Thibodeau, the two-time Coach of the Year whom the Knicks fired after the 2025 season, is expected to be a strong candidate. Perry also said the next coach will be chosen around rookie guard Darius Acuff Jr., calling that \"our top priority\".\n\nWoodson's first game in charge is on Sunday 6 December, away to the Denver Nuggets.\n\nRevised, 4 December 2026: the search title now names the Sacramento Kings in full; no facts changed.\n\nSources: Sacramento Kings, ESPN",
    status: "verified",
    publishedAt: "2026-12-04T07:39:58-05:00",
    updatedAt: "2026-12-04T11:14:21-05:00",
    index: "index",
    photo: {"src":"/photos/basketball-2026-12-04-kings-fire-doug-christie.webp","square":"/photos/sq/basketball-2026-12-04-kings-fire-doug-christie.webp","alt":"Golden 1 Center, home arena of the Sacramento Kings, from the air, photographed 2026","width":960,"height":1200,"licence":{"name":"CC BY 4.0","url":"https://creativecommons.org/licenses/by/4.0","source":"https://commons.wikimedia.org/wiki/File:Golden_1_Center_aerial_view.jpg","attribution":"Quintin Soloviev"}},
    seoTitle: "Sacramento Kings fire Doug Christie; Mike Woodson interim",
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
