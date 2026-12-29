/* source-links.mjs — the sources line: named outlets become links.

   Every desk entry closes on a "Sources: ..." paragraph, and until 2026-08-09 not one word of
   it was a link, on a site whose whole pitch is that each claim is checked against two named
   sources. A reader could read the names and had no way to go and look.

   This lives in shared/ because TWO surfaces render that paragraph: the canonical article page
   (scripts/build-article-pages.mjs) and the RSS body in content:encoded (scripts/build-rss.mjs).
   They shipped different treatments of the same sentence until 2026-08-09 — the page linked the
   outlets, the feed did not — which is exactly the drift a single module prevents. Anything else
   that grows a sources line imports from here rather than re-declaring the map.

   SOURCE_LINKS is a hand-written allowlist mapping an exact string to that publication's or
   organisation's own canonical home page. NOTHING here is derived, guessed or pattern-built: a
   URL is either verifiably that outlet's front door or the name is absent from this map and
   ships as plain text, which is what happens to journalists' bylines (David Ornstein, Fabrizio
   Romano, Ben Jacobs), aggregators, fan sites and anything ambiguous. These are publication
   home pages, not deep links to the individual story: the desk data records which outlet
   carried a claim, never the article URL, so a per-story link would have to be invented.

   Adding a row is a two-part claim: that the string only ever appears in these paragraphs as a
   citation, and that the URL is that outlet's real home page. Check both before adding one. */
import { esc, escAttr } from "./page-shell.mjs";

export const SOURCE_LINKS = {
  // Named in the brief.
  "The Athletic": "https://www.nytimes.com/athletic/",
  "Sky Sports": "https://www.skysports.com/",
  "BBC Sport": "https://www.bbc.co.uk/sport",
  ESPN: "https://www.espn.com/",
  // Club official sites. Matched on the full "<club> official" phrase, never on the bare club
  // name, because a bare club name in these paragraphs is usually the subject of a claim
  // ("Newcastle United's private position") rather than the source of one.
  "Manchester United official": "https://www.manutd.com/",
  "Chelsea FC official": "https://www.chelseafc.com/",
  // Governing bodies and tours publishing their own results, fixtures and standings.
  "Premier League": "https://www.premierleague.com/",
  "PGA Tour": "https://www.pgatour.com/",
  "ATP Tour": "https://www.atptour.com/",
  "NFL.com": "https://www.nfl.com/",
  "Formula1.com": "https://www.formula1.com/",
  // Wire services and major outlets that appear in this corpus only as citations.
  "Associated Press": "https://apnews.com/",
  "The Washington Post": "https://www.washingtonpost.com/",
  "Sports Illustrated": "https://www.si.com/",
  "CBS Sports": "https://www.cbssports.com/",
  "NBC Sports": "https://www.nbcsports.com/",
  "CBC Sports": "https://www.cbc.ca/sports",
  "Golf Channel": "https://www.golfchannel.com/",
  "Motorsport.com": "https://www.motorsport.com/",
  Autosport: "https://www.autosport.com/",
  Forbes: "https://www.forbes.com/",
  TSN: "https://www.tsn.ca/",
};

// One alternation, longest name first, so "Manchester United official" is matched before any
// shorter substring could be. The lookarounds keep a name from matching inside a longer word
// (ESPN must not fire inside ESPNFC) while still allowing the dotted names.
const SOURCE_NAME_RE = new RegExp(
  `(?<![\\w.])(${Object.keys(SOURCE_LINKS)
    .sort((a, b) => b.length - a.length)
    .map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("|")})(?![\\w])`,
  "g",
);

// Linkifies an ALREADY-ESCAPED sources paragraph. Single pass, so a replacement can never land
// inside markup an earlier replacement wrote, and first mention only: a paragraph citing Sky
// Sports four times gets one link, not four.
export function linkSources(escapedText) {
  const linked = new Set();
  return escapedText.replace(SOURCE_NAME_RE, (name) => {
    if (linked.has(name)) return name;
    linked.add(name);
    return `<a href="${escAttr(SOURCE_LINKS[name])}" rel="noopener">${name}</a>`;
  });
}

// The sources paragraph is the one that opens with "Sources:" (or "Source:"). Outlet names are
// linked there and nowhere else.
export const isSourcesPara = (p) => /^Sources?\s*:/i.test(p);

/* ---------- links to our own stories (founder, 29 Dec 2026: "Make them clickable") ----------
   Desks file a link to an earlier story in two forms, "[words](https://thearchv.ca/...)" and a bare
   "https://thearchv.ca/...". Both used to print as typed, brackets and all, because nothing outside
   the sources line was linked. Only this site's own https addresses become links; an address on any
   other host stays exactly as filed.
     - the bracket form keeps its words;
     - a bare address shows the target story's headline, looked up in `titles`, or the address
       without its scheme when it is not a filed story.
   Links are site-root ("/nfl/..."); build-rss.mjs makes them absolute for the feed.
   `titles` is a Map of "/nfl/questions/2026-12-29/slug/" to headline, from storyTitles(). */
const OWN_LINK_RE = /\[([^\[\]\n]+)\]\(https:\/\/(?:www\.)?thearchv\.ca(\/[^\s()<>"]*)?\)|https:\/\/(?:www\.)?thearchv\.ca(?![\w.-])(\/[^\s()<>"[\]\u201c\u201d\u2013\u2014\u2026]*)?/g;

export const storyTitles = (lanes, segOf) =>
  new Map(lanes.flatMap(({ base, days }) => days.map((d) => [`${base}${segOf(d)}/`, d.headline])));

// Splits filed text into plain strings and { path, label } links. The page, the feed and the plain
// text used in descriptions and schema all read this one parse, so they cannot disagree.
function ownLinkParts(text, titles) {
  const parts = [];
  let at = 0;
  for (const m of String(text).matchAll(OWN_LINK_RE)) {
    const words = m[1];
    let path = (words === undefined ? m[3] : m[2]) || "/";
    let end = m.index + m[0].length;
    if (words === undefined) {
      // A full stop or comma after a bare address belongs to the sentence, not to the address.
      const tail = path.match(/[.,;:!?'\u2019]+$/);
      if (tail) { path = path.slice(0, -tail[0].length); end -= tail[0].length; }
    }
    const page = path.replace(/[?#].*$/, "").replace(/\/?$/, "/");
    parts.push(String(text).slice(at, m.index));
    parts.push({ path, label: words ?? titles.get(page) ?? `thearchv.ca${path}` });
    at = end;
  }
  parts.push(String(text).slice(at));
  return parts;
}

// The body as a reader sees it, with no markup: for the meta description and the FAQ answer.
export const plainOwnLinks = (text, titles = new Map()) =>
  ownLinkParts(text, titles).map((x) => (typeof x === "string" ? x : x.label)).join("");

/* The app feed's form of a filed body (29 Dec 2026). With no link to our own site it is the body as
   filed and nothing else. With one, `body` is the plain text above and `bodyMarkdown` is the same
   text with each of our links as [label](https://thearchv.ca/path) and everything else escaped, so
   inline-only Markdown (the app's AttributedString) renders exactly `body` plus those links. "!" and
   "^" are escaped because one straight before a link turns it into an image or an attribute, and
   "://" and "www." because the parser links bare addresses by itself. */
const mdEsc = (s) => s.replace(/[\\`*_[\]<>&~!^#]|:(?=\/\/)|(?<=www)\./gi, "\\$&");
export function feedBody(text, titles = new Map()) {
  const parts = ownLinkParts(text, titles);
  if (parts.length === 1) return { body: text };
  return {
    body: plainOwnLinks(text, titles),
    bodyMarkdown: parts.map((x) => (typeof x === "string" ? mdEsc(x) : `[${mdEsc(x.label)}](https://thearchv.ca${x.path})`)).join(""),
  };
}

// One paragraph as inner HTML: escaped, our own story links made, and outlets linked when it is the
// sources line. Both callers build their own <p> around it (the page adds
// class="article__sources", the feed does not).
export const sourcesAwareParagraph = (p, titles = new Map()) =>
  isSourcesPara(p)
    ? linkSources(esc(p))
    : ownLinkParts(p, titles)
      .map((x) => (typeof x === "string" ? esc(x) : `<a href="${escAttr(x.path)}">${esc(x.label)}</a>`))
      .join("");

// Bare addresses of our own pages in HTML that is already built (the older long reads print "Read
// it: https://thearchv.ca/..."). Text inside a link or a tag is left alone.
export const linkOwnAddresses = (html) =>
  String(html).split(/(<a\b[^>]*>.*?<\/a>|<[^>]+>)/s).map((part, i) => (i % 2 ? part
    : part.replace(/https:\/\/thearchv\.ca(\/[\w/#-]*)/g, (_m, path) => `<a href="${path}">thearchv.ca${path}</a>`))).join("");

/* A correction names its source as a bare address in brackets, "(https://www.espn.com/...)". Inside
   a dated note, and only there, that address becomes a link showing the site it goes to. It runs on
   the finished paragraph, on text outside any tag, so a link already made is never touched. */
const NOTE_URL_RE = /(^|[\s(])https:\/\/((?:[a-z0-9-]+\.)+[a-z]{2,})(\/[^\s<>()"]*)?/gi;
const urlTail = (path) => (path.match(/[.,;:!?]+$/) || [""])[0];
/** Every bare https address in finished HTML, outside any tag or link, as a link named by its site. */
export const linkAddresses = (html) =>
  String(html).split(/(<a\b[^>]*>.*?<\/a>|<[^>]+>)/).map((part, i) => (i % 2 ? part : part.replace(NOTE_URL_RE, (_m, lead, host, path = "") => {
    const tail = urlTail(path);
    const href = `https://${host}${tail ? path.slice(0, -tail.length) : path}`;
    return `${lead}<a href="${href.replace(/"/g, "&quot;")}" rel="noopener">${host.replace(/^www\./, "")}</a>${tail}`;
  }))).join("");
export const linkNoteSources = (html) =>
  NOTE_LABEL.test(String(html).replace(/^<a [^>]*>([^<]*)<\/a>/, "$1")) ? linkAddresses(html) : String(html);
/** The same address in the app feed's plain text: the site's name, as the page shows it. Dated notes
    only, and never one of our own addresses, which feedBody() turns into links. */
export const shortNoteSources = (body) =>
  String(body ?? "").split(/(\n{2,})/).map((p) => (NOTE_LABEL.test(p)
    ? p.replace(NOTE_URL_RE, (m, lead, host, path = "") => (/^(?:www\.)?thearchv\.ca$/i.test(host) ? m : `${lead}${host.replace(/^www\./, "")}${urlTail(path)}`))
    : p)).join("");

// Dated note paragraphs ("Correction, 22 September 2026: ...", also Update / Revised / Revision)
// link their label to the corrections log on /about/ (founder, 3 Dec 2026: "Restore both").
// Takes the paragraph's already-escaped HTML; the label itself carries no escapable characters.
export const CORRECTIONS_LOG_PATH = "/about/#log";
const NOTE_LABEL = /^((?:Correction|Update|Revised|Revision), \d{1,2} [A-Za-z]+(?: \d{4})?):/;
export const noteLinked = (html) =>
  String(html).replace(NOTE_LABEL, (_m, label) => `<a class="article__note-link" href="${CORRECTIONS_LOG_PATH}">${label}</a>:`);

// tests-by-assertion, same convention as metaDescription in build-article-pages.mjs: a
// regression fails the build, in whichever script imported this module first.
(function selfTestSourceLinks() {
  const out = sourcesAwareParagraph("Sources: Sky Sports; ESPN and Sky Sports again; David Ornstein; Manchester United official.");
  if (!out.includes('<a href="https://www.skysports.com/" rel="noopener">Sky Sports</a>')) {
    throw new Error(`linkSources self-test: expected a Sky Sports link, got ${out}`);
  }
  if ((out.match(/skysports\.com/g) || []).length !== 1) {
    throw new Error("linkSources self-test: only the first mention of a source should be linked");
  }
  if (out.includes(">David Ornstein<") || out.includes("David Ornstein</a>")) {
    throw new Error("linkSources self-test: a journalist's name must stay plain text");
  }
  if (!out.includes('<a href="https://www.manutd.com/" rel="noopener">Manchester United official</a>')) {
    throw new Error("linkSources self-test: the club-official phrase should link to the club site");
  }
  const body = ["Sky Sports report that Manchester United moved.", "Sources: Sky Sports."]
    .map((p) => sourcesAwareParagraph(p))
    .join("\n");
  if ((body.match(/<a /g) || []).length !== 1) {
    throw new Error("linkSources self-test: only the sources paragraph may be linkified");
  }
  const own = linkOwnAddresses('<p>Read it: https://thearchv.ca/desk/ <a href="https://thearchv.ca/desk/">https://thearchv.ca/desk/</a></p>');
  if (own !== '<p>Read it: <a href="/desk/">thearchv.ca/desk/</a> <a href="https://thearchv.ca/desk/">https://thearchv.ca/desk/</a></p>') {
    throw new Error(`linkOwnAddresses self-test: got ${own}`);
  }
  const src = linkNoteSources("Correction, 8 December 2026: 9-1 is right (https://www.espn.com/nfl/recap?gameId=4&amp;x=1).");
  if (src !== 'Correction, 8 December 2026: 9-1 is right (<a href="https://www.espn.com/nfl/recap?gameId=4&amp;x=1" rel="noopener">espn.com</a>).') {
    throw new Error(`linkNoteSources self-test: got ${src}`);
  }
  if (linkNoteSources("See https://www.espn.com/x.") !== "See https://www.espn.com/x.") {
    throw new Error("linkNoteSources self-test: only dated notes are linked");
  }
  const noted = shortNoteSources("See https://www.espn.com/x.\n\nCorrection, 8 December 2026: 9-1 is right (https://www.espn.com/nfl/recap?gameId=4). See https://thearchv.ca/desk/.");
  if (noted !== "See https://www.espn.com/x.\n\nCorrection, 8 December 2026: 9-1 is right (espn.com). See https://thearchv.ca/desk/.") {
    throw new Error(`shortNoteSources self-test: got ${noted}`);
  }
  const titles = storyTitles([{ base: "/nfl/questions/", days: [{ date: "2026-12-29", slug: "a-b", headline: 'Bears & "Lions"' }] }], (d) => `${d.date}/${d.slug}`);
  const story = "https://thearchv.ca/nfl/questions/2026-12-29/a-b/";
  const storyLink = (label) => `<a href="/nfl/questions/2026-12-29/a-b/">${label}</a>`;
  for (const [filed, html, plain] of [
    [`They [beat <them>](${story}). Next`, `They ${storyLink("beat &lt;them&gt;")}. Next`, "They beat <them>. Next"],
    [`It is here: ${story}`, `It is here: ${storyLink('Bears &amp; "Lions"')}`, 'It is here: Bears & "Lions"'],
    [`Won (${story}), then ${story}.`, `Won (${storyLink('Bears &amp; "Lions"')}), then ${storyLink('Bears &amp; "Lions"')}.`, 'Won (Bears & "Lions"), then Bears & "Lions".'],
    [`\u201c${story}\u201d and ${story}\u2026`, `\u201c${storyLink('Bears &amp; "Lions"')}\u201d and ${storyLink('Bears &amp; "Lions"')}\u2026`, '\u201cBears & "Lions"\u201d and Bears & "Lions"\u2026'],
    ["See https://thearchv.ca/about/.", 'See <a href="/about/">thearchv.ca/about/</a>.', "See thearchv.ca/about/."],
    ["[x](https://example.com/a) https://thearchv.ca.evil.com/ [y](javascript:alert)", null, null],
  ]) {
    const got = sourcesAwareParagraph(filed, titles);
    if (got !== (html ?? filed)) throw new Error(`own-link self-test: expected ${html ?? filed}, got ${got}`);
    if (plainOwnLinks(filed, titles) !== (plain ?? filed)) throw new Error(`own-link self-test: plain text of ${filed} is wrong`);
  }
  const odd = storyTitles([{ base: "/f1/questions/", days: [{ date: "2026-12-29", headline: "A [b] *c* _d_ \\ R&D" }] }], (d) => d.date);
  const at = "https://thearchv.ca/f1/questions/2026-12-29/";
  for (const [filed, body, bodyMarkdown] of [
    ["No link: *a* [b](https://example.com/) & c_d", "No link: *a* [b](https://example.com/) & c_d", undefined],
    [`One.\n\nSee ${at}.\n\nThree.`, "One.\n\nSee A [b] *c* _d_ \\ R&D.\n\nThree.", `One.\n\nSee [A \\[b\\] \\*c\\* \\_d\\_ \\\\ R\\&D](${at}).\n\nThree.`],
    [`*x* R&amp;D \\ <b> ~~y~~ #1 [the *big* a_b \\ R&D](https://www.thearchv.ca/f1/)`, "*x* R&amp;D \\ <b> ~~y~~ #1 the *big* a_b \\ R&D", "\\*x\\* R\\&amp;D \\\\ \\<b\\> \\~\\~y\\~\\~ \\#1 [the \\*big\\* a\\_b \\\\ R\\&D](https://thearchv.ca/f1/)"],
    [`Won![x](${at})^[y](${at}) (https://www.espn.com/a_b)`, "Won!x^y (https://www.espn.com/a_b)", `Won\\![x](${at})\\^[y](${at}) (https\\://www\\.espn.com/a\\_b)`],
  ]) {
    const got = feedBody(filed, odd);
    if (got.body !== body || got.bodyMarkdown !== bodyMarkdown) throw new Error(`feedBody self-test: got ${JSON.stringify(got)} for ${filed}`);
  }
  const note = noteLinked("Correction, 22 September 2026: this page said 982 days.");
  if (!note.startsWith('<a class="article__note-link" href="/about/#log">Correction, 22 September 2026</a>:')) {
    throw new Error(`noteLinked self-test: expected the label linked to the log, got ${note}`);
  }
  if (noteLinked("United corrected course on 22 September.") !== "United corrected course on 22 September.") {
    throw new Error("noteLinked self-test: an ordinary paragraph must pass through unchanged");
  }
})();
