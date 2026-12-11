// Hockey, the Question Desk (founder, 10 Dec 2026). The NHL and the PWHL: the questions fans are
// asking, each answered on its own page at /hockey/questions/<date>/<slug>/.
// status 'verified' = filed and checked against its named sources.
// The daily engine (../scripts/archv-site-commit.mjs, key `hockey`) prepends new entries
// after the anchor line below; keep that line byte-stable. Shares the DayEntry shape with
// football so the build scripts and feed treat every sport identically. Starts empty by design.
import type { DayEntry } from './worldCupDays';

export const hockeyDays: DayEntry[] = [
  {
    date: "2026-12-11",
    slug: "connor-mcdavid-73-points-34-games-oilers-beat-sabres",
    day: "Friday",
    headline: "Connor McDavid reaches 73 points in 34 games, most since Mario Lemieux in 1995-96",
    dek: "Connor McDavid scored twice in the Edmonton Oilers' 3-1 win over the Buffalo Sabres on 10 December and now has 73 points after 34 games.",
    body: "Connor McDavid scored twice and set up a third goal as the Edmonton Oilers beat the Buffalo Sabres 3-1 at KeyBank Center on Thursday, 10 December 2026. That leaves him on 73 points (21 goals, 52 assists) after 34 games of the NHL season, and NHL.com says nobody has had more before his 35th game since Mario Lemieux put up 90 in 34 games in 1995-96.\n\nESPN Research counts it another way. McDavid is the first player with at least 20 goals and 50 assists inside his team's first 35 games since Lemieux that same season, and only Lemieux (three times) and Wayne Gretzky (eight times) had done it before him.\n\nThe first goal took 23 seconds. McDavid carried the puck straight at the Buffalo pair of Owen Power and Conor Timmins, got it back when it came off Timmins' stick, held Power off and slid a shot past goalie Colten Ellis. The second came on a four-on-three power play at 18:34 of the second period, when he lifted his own rebound over Ellis. Leon Draisaitl made it 3-0 on another power play at 7:27 of the third, and Tage Thompson scored for Buffalo 25 seconds later.\n\nThe win was Edmonton's sixth in a row. The Oilers are 23-7-4 and top of the NHL on 50 points, one ahead of the Carolina Hurricanes, who have played four fewer games, according to the league standings on 11 December.\n\nMcDavid's point streak is now 10 games, with 18 points (eight goals, 10 assists) in that run, per NHL.com. He is the second player in league history with 20 point streaks of 10 games or more; Gretzky had 31. It was also his 164th three-point game, level with Jari Kurri for 10th all time, and his 21 goals make this his 11th straight season with at least 20.\n\nTristan Jarry made 25 saves in his first start since 27 November. Evan Bouchard assisted on McDavid's power-play goal for his 50th point in his 34th game, and NHL.com says only Bobby Orr and Paul Coffey reached 50 points that quickly as defencemen.\n\nMcDavid put the run down to the group around him. \"We're more detailed, we're more engaged, we're more competitive,\" he said after the game, as quoted by NHL.com and ESPN.\n\nEdmonton's next game is in Ottawa against the Senators on Saturday, 12 December, at 7 p.m. ET.\n\nSources: NHL.com, ESPN",
    status: "verified",
    publishedAt: "2026-12-11T09:37:30-05:00",
    index: "index",
    photo: {"src":"/photos/hockey-2026-12-11-connor-mcdavid-oilers.webp","square":"/photos/sq/hockey-2026-12-11-connor-mcdavid-oilers.webp","alt":"Connor McDavid of the Edmonton Oilers, number 97, during a game against the Seattle Kraken, photographed 2023","width":960,"height":1200,"licence":{"name":"CC BY-SA 2.0","url":"https://creativecommons.org/licenses/by-sa/2.0","source":"https://commons.wikimedia.org/wiki/File:Evans_mcdavid_10_2_(53232495354).jpg","attribution":"Jenn G from Seattle, WA"}},
    seoTitle: "Connor McDavid: 73 points in 34 games, most since Lemieux",
    sources: [{"outlet":"NHL.com","url":"https://www.nhl.com/news/edmonton-oilers-buffalo-sabres-game-recap-december-10-2026","published":"2026-12-10"},{"outlet":"ESPN","url":"https://www.espn.com/nhl/story/_/id/50751445/connor-mcdavid-joins-lemieux-gretzky-rare-scoring-record","published":"2026-12-11"}],
    tier: "confirmed",
  },
  {
    date: "2026-12-10",
    slug: "jake-oettinger-sixth-shutout-stars-maple-leafs",
    day: "Thursday",
    headline: "Jake Oettinger posts NHL-leading sixth shutout as Stars blank Maple Leafs 3-0",
    dek: "Jake Oettinger stopped all 30 Toronto Maple Leafs shots on 9 December for his sixth shutout of the season, twice as many as any other NHL goalie.",
    body: "Jake Oettinger stopped all 30 shots the Toronto Maple Leafs put on him on Wednesday, 9 December 2026, and the Dallas Stars won 3-0 at American Airlines Center. It was his sixth shutout of the 2026-27 NHL season, the most in the league and a career high.\n\nNobody else has more than three. NHL.com's goalie leaders have Pyotr Kochetkov of the Carolina Hurricanes, Karel Vejmelka of the Utah Mammoth and Joel Hofer of the St. Louis Blues tied on three. Oettinger's 17 wins are one behind Jesper Wallstedt of the Minnesota Wild.\n\nToronto outshot Dallas 30-21 and still never scored. Their best chance, according to the Associated Press, was a Troy Stecher shot that rang off the crossbar late in the second period.\n\nDallas scored all three of its goals after the first intermission. Tyler Seguin opened it on the power play at 1:50 of the second period. Nils Lundkvist made it 2-0 at 15:00 of the second, and Jason Robertson scored at 9:56 of the third. Sergei Bobrovsky made 18 saves for Toronto.\n\nThe Stars have won four of their last five and sit third in the Central Division on 40 points, at 19-9-2. The Maple Leafs are winless in three (0-2-1) and seventh in the Atlantic Division on 27 points, at 11-16-5.\n\nBoth teams play again on Saturday, 12 December: the Maple Leafs host the Vegas Golden Knights, and the Stars host the St. Louis Blues.\n\nSources: NHL.com, Associated Press via ESPN",
    status: "verified",
    publishedAt: "2026-12-10T09:36:18-05:00",
    index: "index",
    photo: {"src":"/photos/hockey-2026-12-10-jake-oettinger-sixth-shutout.webp","square":"/photos/sq/hockey-2026-12-10-jake-oettinger-sixth-shutout.webp","alt":"Dallas Stars goaltender Jake Oettinger making a save against the Washington Capitals, photographed 2022","width":960,"height":1200,"licence":{"name":"CC BY-SA 2.0","url":"https://creativecommons.org/licenses/by-sa/2.0","source":"https://commons.wikimedia.org/wiki/File:Jake_Oettinger_(51951393703)_(cropped).jpg","attribution":"All-Pro Reels"}},
    seoTitle: "Jake Oettinger sixth shutout: Stars beat Maple Leafs 3-0",
    sources: [{"outlet":"NHL.com","url":"https://www.nhl.com/gamecenter/tor-vs-dal/2026/12/09/2026020497","published":"2026-12-09"},{"outlet":"ESPN (Associated Press)","url":"https://www.espn.com/nhl/recap?gameId=401892892","published":"2026-12-10"}],
    tier: "confirmed",
  },
  {
    date: "2026-12-10",
    slug: "kirsten-simms-pwhl-record-five-points-sceptres-havoc",
    day: "Thursday",
    headline: "Kirsten Simms sets PWHL record with five points as Sceptres rout Havoc 10-2",
    dek: "Toronto Sceptres rookie Kirsten Simms scored three and set up two against the Hamilton Havoc on 8 December, and Toronto's 10 goals are a PWHL record.",
    body: "Kirsten Simms needed two games to break a Professional Women's Hockey League record. The Toronto Sceptres rookie scored a hat trick and added two assists on Tuesday, 8 December 2026, the most points by one player in a PWHL game, as Toronto beat the expansion Hamilton Havoc 10-2 at Coca-Cola Coliseum. It was her second career game and her first in Toronto, in front of 7,454.\n\nThe team broke a record of its own. Toronto's 10 goals are the most any PWHL club has scored in a game, according to the league's recap. The old mark of eight was set by the Ottawa Charge against the Minnesota Frost on 13 February 2025 and matched by Minnesota at Boston on 3 May 2025. The 12 combined goals and the eight-goal margin are also league records.\n\nSimms, the eighth overall pick in the 2026 PWHL Draft, scored her first professional goal at 6:27 of the first period, finishing a two-on-one pass from Kiara Zanon. Her second came early in the second period, from a Sara Hjalmarsson pass in front, and she finished the hat trick at 17:09 of the third. She also set up a Kali Flanagan power-play goal and a Zanon goal early in the third.\n\nToronto led 6-0 after two periods. Natalie Spooner scored twice in 65 seconds late in the second. Flanagan and Jamie Nelson, another rookie, scored twice each. Nelson's first, in the opening period, was her first PWHL goal.\n\nHamilton got one thing to keep. Sara Stewart scored nine seconds into the third period, the first goal in Havoc history, and Allyson Simpson added the second later in the period. Kayle Osborne stopped 18 of 24 shots before Emma-Sofie Nordström came on in her PWHL debut and stopped 16 of 20. The Havoc lost their first game 1-0 to the Montreal Victoire on Saturday and are still looking for their first win.\n\nLate in the second period, Hamilton's Abby Hustler cross-checked Simms, which started a scrum in the Havoc zone, the Associated Press reported. Simms was shaken up and stayed in the game.\n\nAfterwards she told the Sceptres it was \"truly a dream come true\" to play her first game in Toronto, with her father in the building.\n\nToronto host the Boston Fleet on Saturday, 12 December. Hamilton play their home opener against the Ottawa Charge on Sunday, 13 December.\n\nSources: Associated Press via ESPN, PWHL (thepwhl.com)",
    status: "verified",
    publishedAt: "2026-12-10T09:36:16-05:00",
    index: "index",
    photo: {"src":"/photos/hockey-2026-12-10-kirsten-simms-pwhl-record.webp","square":"/photos/sq/hockey-2026-12-10-kirsten-simms-pwhl-record.webp","alt":"Kirsten Simms in a Wisconsin Badgers uniform during a college game at LaBahn Arena, photographed 2024","width":960,"height":1200,"licence":{"name":"CC BY-SA 4.0","url":"https://creativecommons.org/licenses/by-sa/4.0","source":"https://commons.wikimedia.org/wiki/File:Kirsten_Simms_(Wisconsin_Badgers_women%27s_ice_hockey)_during_game_against_St._Cloud_State_Huskies_at_LaBahn_Arena_in_Madison,_Wisconsin,_on_Feb._4,_2024_IMG7932.jpg","attribution":"SecretName101"}},
    seoTitle: "Kirsten Simms sets PWHL five-point record in 10-2 win",
    sources: [{"outlet":"PWHL","url":"https://www.thepwhl.com/en/news/2026/december/08/simms-shines-bright-on-record-breaking-night-in-toronto","published":"2026-12-08"},{"outlet":"ESPN (Associated Press)","url":"https://www.espn.com/espn/story/_/id/50728382/kirsten-simms-toronto-set-pwhl-records-toronto","published":"2026-12-09"}],
    tier: "confirmed",
  },
];
