// Combat, the Question Desk (founder, 10 Dec 2026). Boxing and MMA, men's and women's, covered
// equally: the questions fans are asking, each answered on its own page at
// /combat/questions/<date>/<slug>/. status 'verified' = filed and checked against its named sources.
// The daily engine (../scripts/archv-site-commit.mjs, key `combat`) prepends new entries
// after the anchor line below; keep that line byte-stable. Shares the DayEntry shape with
// football so the build scripts and feed treat every sport identically. Starts empty by design.
import type { DayEntry } from './worldCupDays';

export const combatDays: DayEntry[] = [
  {
    date: "2026-12-10",
    slug: "tyson-fury-vs-anthony-joshua-vacant-wba-heavyweight-title-cardiff",
    day: "Thursday",
    headline: "Tyson Fury and Anthony Joshua fight for vacant WBA heavyweight title in Cardiff",
    dek: "Tyson Fury and Anthony Joshua meet for the vacant WBA heavyweight title at Cardiff's Principality Stadium on Friday, 11 December, live on Netflix.",
    body: "Tyson Fury and Anthony Joshua fight for the vacant WBA heavyweight title on Friday, 11 December 2026, at the Principality Stadium in Cardiff, Wales. Netflix carries the card from 6 p.m. ET, at no extra cost to subscribers, and BBC Sport expects the main event to start in the early hours of Saturday, UK time. BBC Sport describes the belt as the WBA's \"super\" title.\n\nThe fight was first talked about in 2021, when both men were unbeaten. Five years, two Oleksandr Usyk defeats each and a good deal of shouting later, it has a date. BBC Sport expects more than 70,000 people in the stadium.\n\nFury is 38 and 36-2-1 with 25 knockouts. He lost twice on points to Usyk in 2024, then came back this year to beat Arslanbek Makhmudov on a decision in April and stop Mariusz Wach in the seventh round in July. The bookmakers have him as the favourite.\n\nJoshua is 37 and 30-4 with 27 knockouts. Daniel Dubois knocked him out in the fifth round at Wembley Stadium in September 2024. Since then he has stopped Jake Paul and Kristian Prenga, the Prenga win coming in July, his only fight of 2026.\n\nBoth are two-time heavyweight champions, and across 73 professional fights they share six opponents. Each lost twice to Usyk and beat the other five, a list that runs from Wladimir Klitschko to Francis Ngannou.\n\nThe ring walk went to a coin toss on Wednesday in Newport. Joshua's promoter, Eddie Hearn, had wanted the order settled on an arcade punch machine. Fury turned that down because he did not want to risk a hand injury in fight week, won the toss and chose to walk second, the slot that by custom goes to the champion or the bigger draw. Lennox Lewis, the former undisputed champion, called walking second \"a big advantage\".\n\nThe same news conference ended with the promoters, Hearn and Frank Warren, shouting over the fighters. Fury told reporters earlier in the week that a win over Joshua would not make his top five and that he already has a fight booked for the first quarter of 2027. He has not said against whom.\n\nThe undercard starts on Friday evening in Cardiff. Fury and Joshua are due in the ring after midnight UK time, which is Friday evening in North America.\n\nSources: ESPN, BBC Sport",
    status: "verified",
    publishedAt: "2026-12-10T09:16:58-05:00",
    index: "index",
    photo: {"src":"/photos/combat-2026-12-10-fury-joshua-principality-stadium.webp","square":"/photos/sq/combat-2026-12-10-fury-joshua-principality-stadium.webp","alt":"The Principality Stadium in Cardiff, Wales, seen from the street, photographed September 2023","width":960,"height":1200,"licence":{"name":"CC BY-SA 4.0","url":"https://creativecommons.org/licenses/by-sa/4.0","source":"https://commons.wikimedia.org/wiki/File:Principality_Stadium_September_2023_04.jpg","attribution":"DaHuzyBru"}},
    seoTitle: "Tyson Fury vs Anthony Joshua: date, title, how to watch",
    sources: [{"outlet":"ESPN","url":"https://www.espn.com/boxing/story/_/id/50721966/fury-joshua-boxing-numbers-data","published":"2026-12-09"},{"outlet":"BBC Sport","url":"https://www.bbc.co.uk/sport/boxing/articles/c6n4kql8x759o","published":"2026-12-10"}],
    tier: "confirmed",
    expires: "2026-12-12",
  },
];
