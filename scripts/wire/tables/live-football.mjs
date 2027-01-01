/* live-football.mjs: football tables from the files thearchv.ca already publishes for its live
   scores. scores-poll (supabase/functions) asks API-Football for every Premier League and
   Champions League match of the season four times a day and writes one public file per team. This
   reads those files, so it needs no key and spends none of the API-Football quota.

   The files hold matches, not standings, so the tables are worked out here. A points deduction
   is not a match result: it goes in DEDUCTIONS by hand, or the table is wrong. */
export const LIVE_BASE = "https://fpsfnhjxczzyqurzbqpt.supabase.co/storage/v1/object/public/live/";
export const LIVE_ATTR = { name: "API-Football", attribution: "Fixtures and results: API-Football. Tables computed by The ARCHV.", url: "https://www.api-football.com/", licence: null, licenceUrl: null, adapted: true };
export const UNITED_ID = 33;

// Points taken off by a league, by season (the year it starts in), then API-Football team id.
// Example: { 2027: { 45: 10 } } takes 10 points from Everton in 2027/28.
export const DEDUCTIONS = {};

// A season's league matches. A listing with fewer has lost some, and its table would be wrong.
const MATCHES = { "premier-league": 380, "champions-league": 144 };
// Codes for a match that is still to come or in play. One that kicked off this long ago and is
// still here means the files have stopped moving. Postponed and suspended matches have other codes.
const OPEN = new Set(["NS", "1H", "HT", "2H", "ET", "BT", "P", "LIVE"]);
const OVERDUE_MS = 12 * 3_600_000;
const AT_ONCE = 8;

// The full and short names the tables have always shown, by API-Football team id, so a change of
// source changes no name. A club not listed here shows API-Football's own name.
const NAMES = {
  42: ["Arsenal FC", "Arsenal"],
  50: ["Manchester City FC", "Man City"],
  51: ["Brighton & Hove Albion FC", "Brighton"],
  40: ["Liverpool FC", "Liverpool"],
  63: ["Leeds United FC", "Leeds"],
  55: ["Brentford FC", "Brentford"],
  49: ["Chelsea FC", "Chelsea"],
  66: ["Aston Villa FC", "Aston Villa"],
  34: ["Newcastle United FC", "Newcastle"],
  35: ["AFC Bournemouth", "Bournemouth"],
  64: ["Hull City AFC", "Hull City"],
  47: ["Tottenham Hotspur FC", "Spurs"],
  65: ["Nottingham Forest FC", "Nott'm Forest"],
  45: ["Everton FC", "Everton"],
  33: ["Manchester United FC", "Man Utd"],
  746: ["Sunderland AFC", "Sunderland"],
  1346: ["Coventry City FC", "Coventry"],
  36: ["Fulham FC", "Fulham"],
  52: ["Crystal Palace FC", "Palace"],
  57: ["Ipswich Town FC", "Ipswich Town"],
  541: ["Real Madrid CF", "Real Madrid"],
  529: ["FC Barcelona", "Barça"],
  85: ["Paris Saint-Germain FC", "PSG"],
  895: ["Como 1907", "Como"],
  543: ["Real Betis Balompié", "Real Betis"],
  165: ["Borussia Dortmund", "Dortmund"],
  228: ["Sporting Clube de Portugal", "Sporting CP"],
  645: ["Galatasaray SK", "Galatasaray"],
  505: ["FC Internazionale Milano", "Inter"],
  212: ["FC Porto", "Porto"],
  569: ["Club Brugge KV", "Club Brugge"],
  533: ["Villarreal CF", "Villarreal"],
  611: ["Fenerbahçe SK", "Fenerbahçe"],
  157: ["FC Bayern München", "Bayern"],
  530: ["Club Atlético de Madrid", "Atleti"],
  550: ["FK Shakhtar Donetsk", "Shakhtar"],
  172: ["VfB Stuttgart", "Stuttgart"],
  1026: ["LASK Linz", "LASK"],
  759: ["Viking FK", "Viking"],
  173: ["RB Leipzig", "RB Leipzig"],
  492: ["SSC Napoli", "Napoli"],
  79: ["Lille OSC", "Lille"],
  327: ["FK Bodø/Glimt", "Bodø/Glimt"],
  497: ["AS Roma", "Roma"],
  116: ["Racing Club de Lens", "RC Lens"],
  197: ["PSV", "PSV"],
  560: ["SK Slavia Praha", "Slavia Praha"],
  575: ["PAE AEK", "AEK Athens"],
  209: ["Feyenoord Rotterdam", "Feyenoord"],
  13976: ["Sabah FK", "Sabah"],
  656: ["ŠK Slovan Bratislava", "Slovan Bratislava"],
};
const nameOf = (side) => NAMES[side.id]?.[0] ?? side.name;
const shortOf = (side) => NAMES[side.id]?.[1] ?? side.name;

const isLeague = (m) => m.competition.key === "premier-league" || /^League Stage\b/.test(m.competition.round ?? "");

/* ---------- reading the files ---------- */
// Every match in the files, once each. Both clubs' files carry it: a finished copy wins.
export function gather(files) {
  const byId = new Map();
  for (const f of files) for (const m of f.matches) {
    if (!byId.get(m.id)?.status.finished) byId.set(m.id, m);
  }
  return [...byId.values()].sort((a, b) => Date.parse(a.kickoff) - Date.parse(b.kickoff) || a.id - b.id);
}

// { matches } or { failed }.
export async function readLive(get, season) {
  const index = await get(`${LIVE_BASE}teams/index.json`, { offlineName: "live-teams-index.json" });
  if (!index.ok) return { failed: `fetch-failed:${index.status}` };
  if (index.json?.schema !== "archv-teams/1") return { failed: "parse-error" };
  if (index.json.season !== season) return { failed: "other-season" };
  const ids = index.json.clubs.flatMap((c) => c.teams).filter((t) => !t.women).map((t) => t.id);
  const files = [];
  for (let i = 0; i < ids.length; i += AT_ONCE) {
    const batch = await Promise.all(ids.slice(i, i + AT_ONCE).map((id) => get(`${LIVE_BASE}teams/${id}.json`, { offlineName: `live-team-${id}.json` })));
    const bad = batch.find((r) => !r.ok);
    if (bad) return { failed: `fetch-failed:${bad.status}` };
    if (batch.some((r) => r.json?.schema !== "archv-team/1")) return { failed: "parse-error" };
    files.push(...batch.map((r) => r.json));
  }
  return { matches: gather(files) };
}

/* ---------- the tables ---------- */
// Points, goal difference and goals scored order both leagues. UEFA then counts away goals, wins
// and away wins. The Premier League splits clubs level on all three only where it decides the
// title, Europe or relegation, so there the name does.
const UEFA = [(t) => t.pts, (t) => t.gd, (t) => t.gf, (t) => t.away, (t) => t.w, (t) => t.awayWins];
const ORDER_BY = { "premier-league": UEFA.slice(0, 3), "champions-league": UEFA };

// { rows } in the shape football.mjs checks and publishes, or { failed }.
export function standings(matches, key, { season, nowMs, deductions = DEDUCTIONS }) {
  const league = matches.filter((m) => m.competition.key === key && isLeague(m));
  if (!league.length) return { failed: key === "champions-league" ? "no-league-phase" : "no-fixtures" };
  if (league.length !== MATCHES[key]) return { failed: `fixtures ${league.length} != ${MATCHES[key]}` };
  if (isOverdue(league, nowMs)) return { failed: "source-stale" };
  const teams = new Map();
  const team = (s) => {
    if (!teams.has(s.id)) teams.set(s.id, { id: s.id, side: s, p: 0, w: 0, d: 0, gf: 0, ga: 0, away: 0, awayWins: 0 });
    return teams.get(s.id);
  };
  for (const m of league) {
    const h = team(m.home), a = team(m.away);
    if (!m.status.finished) continue;
    const hg = m.home.goals, ag = m.away.goals;
    if (!Number.isInteger(hg) || !Number.isInteger(ag)) return { failed: "score-missing" };
    h.p++; a.p++; h.gf += hg; h.ga += ag; a.gf += ag; a.ga += hg; a.away += ag;
    if (hg > ag) h.w++; else if (hg < ag) { a.w++; a.awayWins++; } else { h.d++; a.d++; }
  }
  const taken = (key === "premier-league" && deductions[season]) || {};
  const rows = [...teams.values()]
    .map((t) => ({ ...t, name: nameOf(t.side), gd: t.gf - t.ga, pts: t.w * 3 + t.d - (taken[t.id] ?? 0) }))
    .sort((x, y) => {
      for (const by of ORDER_BY[key]) if (by(x) !== by(y)) return by(y) - by(x);
      return x.name.localeCompare(y.name);
    })
    .map((t, i) => ({
      name: t.name, short: shortOf(t.side), group: null, ...(t.id === UNITED_ID ? { highlight: true } : {}),
      cells: { pos: i + 1, p: t.p, gd: t.gd, pts: t.pts }, _w: t.w, _d: t.d, _off: taken[t.id] ?? 0,
    }));
  return { rows };
}

const isOverdue = (matches, nowMs) => matches.some((m) => OPEN.has(m.status.code) && nowMs - Date.parse(m.kickoff) > OVERDUE_MS);

/* ---------- United ---------- */
const COMPETITION = { "premier-league": "Premier League", "champions-league": "Champions League" };
const ROUND = { "Round of 32": "Knockout play-off", "Knockout Round Play-offs": "Knockout play-off", "Quarter-finals": "Quarter-final", "Semi-finals": "Semi-final" };
export function roundOf(c) {
  const day = /^(Regular Season|League Stage) - (\d+)$/.exec(c.round ?? "");
  if (day) return day[1] === "League Stage" ? `League phase, matchday ${day[2]}` : `Matchday ${day[2]}`;
  return ROUND[c.round] ?? c.round ?? null;
}

export function united(matches, { today, nowMs }) {
  const ours = matches.filter((m) => m.home.id === UNITED_ID || m.away.id === UNITED_ID);
  const fx = (m) => {
    const kickoff = new Date(m.kickoff).toISOString().replace(".000Z", "Z");
    return { date: kickoff.slice(0, 10), kickoff: m.status.code === "TBD" ? null : kickoff, home: shortOf(m.home), away: shortOf(m.away), competition: COMPETITION[m.competition.key] ?? null, round: roundOf(m.competition) };
  };
  const next = ours.filter((m) => ["NS", "TBD"].includes(m.status.code)).map(fx).filter((m) => m.date >= today).slice(0, 3);
  const last = ours.filter((m) => m.status.finished && Number.isInteger(m.home.goals) && Number.isInteger(m.away.goals))
    .slice(-3).reverse().map((m) => ({ ...fx(m), homeScore: m.home.goals, awayScore: m.away.goals }));
  return { next, last, stale: isOverdue(ours, nowMs) };
}
