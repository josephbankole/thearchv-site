/* build-article-pages.mjs — emits a canonical, self-contained static page for every daily entry
   across all three lanes (Transfer Desk, World Cup, Football Leagues), at:
     dist/desk/<lane>/<date>/index.html      lane one of: transfer, world-cup, leagues
   This is the URL the app's canonical shares point at (see BUILD11-PLAN.md W1/W2) and the primary
   SEO surface for daily entries. Runs AFTER vite build, build-feed.mjs and build-day-pages.mjs (see
   package.json "build"). Follows the public/start/index.html pattern: inline brand styles, the
   PostHog snippet, self-hosted fonts — deliberately standalone, no dependency on the hashed app bundle
   or on content.css (article pages built by build-content.mjs/build-day-pages.mjs use content.css;
   these pages intentionally match public/start/index.html instead, per the founder-approved plan).
   Also extends dist/sitemap.xml through shared/sitemap.mjs: it appends every article URL to
   whatever sitemap already exists in dist at this point (built by build-content.mjs, then extended
   by the lane, reads, section and search generators), so this must run last in the chain. */
import { thumbSrcAttrs } from "./shared/thumbs.mjs";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  SITE, POSTHOG_KEY, esc, escAttr, longDate, LANE_META, clampTitle, answerTitle, answerTitleFlags,
  deskNav, masthead, footer, documentShell, ROBOTS_INDEXABLE, ROBOTS_NOINDEX_FOLLOW,
  cspMeta, scriptHash, extractScriptBody, MASTHEAD_SCRIPT_HASH, POSTHOG_SCRIPT_HASH,
  SPORTS, QUESTION_LANE_META, ORG_REF, ORG_NODE, DESK_BYLINE, DESK_DISCLOSURE, HOW_MADE_PATH,
  appCtaBlock, APP_CTA_STYLES, sentenceDescription, DESC_MAX, entrySeg
} from "./shared/page-shell.mjs";
import { publishedAt, modifiedAt, wasUpdated, dateFieldReport, torontoIso } from "./shared/entry-dates.mjs";
import { isSourcesPara, sourcesAwareParagraph, noteLinked, linkNoteSources, storyTitles, plainOwnLinks } from "./shared/source-links.mjs";
import { entryArt, shareArt, photoCreditHtml } from "./shared/illustrated.mjs";
import { pageCard } from "./shared/page-card.mjs";
import { loadDayData } from "./shared/day-data.mjs";
import { appendUrls } from "./shared/sitemap.mjs";
import { searchDescription } from "./shared/search-descriptions.mjs";
import { retroNoindex, retroNoindexReport, retroInSitemap } from "./shared/retro-noindex.mjs";
import { glossaryEntries } from "./glossary-data.mjs";
import { sentences, abbreviationStop } from "./shared/sentences.mjs";
import { makeLiving } from "./shared/living-answers.mjs";
import { loadContentPages } from "./shared/content-pages.mjs";

/* ---------- evergreen links (founder order 2026-09-11) ----------
   A question that comes back every season (the NFL roster cutdown, how FedEx Cup points work) used
   to land on a dated Answer Desk page that goes stale by the next year. The glossary is the
   site's evergreen, slug-based family, so a dated entry names its standing answer with
   `evergreen: "<glossary slug>"` and the page links to it under the answer. An unknown slug stops
   the build, the same rule relatedList() applies to the glossary's own cross-links: a typo is a
   build error, never a silent broken link. */
/* Since search plan G7 (2026-11-09) the slug may carry a family prefix, "answers:", "explainer:",
   "united:" or "finals:", resolved by scripts/shared/living-answers.mjs. A bare slug is still a
   glossary slug, so every entry filed before then renders byte-identically. */
const { answers } = await loadDayData({ days: false, extras: ["answers"] });
const LIVING = makeLiving({ answers, glossaryEntries, contentPages: loadContentPages() });
function evergreenLink(entry, where) {
  const t = LIVING.evergreenTarget(entry.evergreen, where);
  if (!t) return "";
  return `
        <p class="article__evergreen">The standing answer, kept up to date: <a href="${escAttr(t.href)}">${esc(t.title)}</a></p>`;
}

/* G7 forward link (plan 1.3): a dated page that a living story page collects says so at the top,
   above the standfirst. Its URL, text and index state do not change. */
function forwardLine(section, entry) {
  const stories = LIVING.storiesFor(section.base, entrySeg(entry));
  if (!stories.length) return "";
  const links = stories.map((a) => `<a href="/answers/${escAttr(a.slug)}/">${esc(a.title)}</a>`).join(" · ");
  return `
        <p class="article__evergreen">This is one update in a running story. The whole story, kept current: ${links}</p>`;
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.env.CONTENT_OUT || join(ROOT, "dist");

/* ---------- the typed day data, through scripts/shared/day-data.mjs ----------
   That module is the one loader for src/data/*.ts and it owns the newest-first sort. Prev/next
   "more from the lane" below assumes newest-first, and a single out-of-order commit from the desk
   engine would otherwise scramble it. `readTime` rides in on the same bundle:
   src/lib/readTime.ts is the one copy of read-time on the site (see its header) rather than a
   reimplementation here in .mjs. */
const {
  transferDays, worldCupDays, leaguesDays, sportDays: SPORT_DAYS,
  readLabel, readDuration, wordCount,
  GATES_ENFORCE, indexDecision, sourceProblems, tierProblems, needsExpiry, isExpired, entrySources,
} = await loadDayData({ extras: ["readTime", "entryGates"] });

// The operation's day, in Toronto, for the G6 and G9 date rules (search plan week 4).
const TODAY = torontoIso().slice(0, 10);

// A "section" is one sport+lane's article surface. `base` is the path prefix under which its
// articles live (leading and trailing slash) and is also the lane front the "More from" block
// links to, `sportKey` scopes the masthead tab row and the deskNav. `anchor` is the homepage
// section id; the page no longer links to it (the visible breadcrumb and the Home/More row that
// did were removed on 2026-09-12), and it is kept only so the section shape is unchanged. Football sections keep
// base "/desk/<lane>/" and the homepage anchors, so their emitted pages are byte-identical to
// before bar the masthead sport tab row. New sports get "/<urlBase>/<lane>/" and their section
// root as the anchor. Every downstream string in render() is built from these fields, so nothing
// football-shaped changed value.
const sections = [
  { sportKey: "football", laneKey: "transfer", label: LANE_META.transfer.label, seoSuffix: LANE_META.transfer.seoSuffix, anchor: LANE_META.transfer.anchor, base: "/desk/transfer/", parent: "/desk/transfer/", days: transferDays },
  { sportKey: "football", laneKey: "world-cup", label: LANE_META["world-cup"].label, seoSuffix: LANE_META["world-cup"].seoSuffix, anchor: LANE_META["world-cup"].anchor, base: "/desk/world-cup/", parent: "/desk/world-cup/", days: worldCupDays },
  { sportKey: "football", laneKey: "leagues", label: LANE_META.leagues.label, seoSuffix: LANE_META.leagues.seoSuffix, anchor: LANE_META.leagues.anchor, base: "/desk/leagues/", parent: "/desk/leagues/", days: leaguesDays },
];
for (const sport of SPORTS) {
  if (sport.key === "football") continue;
  for (const laneKey of sport.lanes) {
    const laneMeta = QUESTION_LANE_META[laneKey] || { label: laneKey, seoSuffix: "" };
    sections.push({
      sportKey: sport.key,
      laneKey,
      label: `${sport.label} ${laneMeta.label}`,
      seoSuffix: `${sport.label} ${laneMeta.seoSuffix}`.trim(),
      anchor: `${sport.urlBase}/`,
      base: `/${sport.urlBase}/${laneKey}/`,
      // The breadcrumb parent: the sport root, which is where the lane front canonicalises
      // (build-lane-pages.mjs). Football's parent is its own lane front.
      parent: `/${sport.urlBase}/`,
      days: SPORT_DAYS[sport.key] || [],
    });
  }
}

// Headline by path, for links to our own stories inside a body (source-links.mjs).
const STORY_TITLES = storyTitles(sections, entrySeg);

/* ---------- the sources line ----------
   SOURCE_LINKS, linkSources and isSourcesPara moved to scripts/shared/source-links.mjs on
   2026-08-09, because build-rss.mjs renders the same paragraph into content:encoded and was
   shipping it as flat text. One module, imported by both, so the page and the feed cannot
   disagree about which outlets are linked. The self-tests run when that module loads. */

/* ---------- body: \n\n paragraph breaks, dated "Update, N Jul:" additions stay visible paragraphs ---------- */
function bodyHtml(text, sources = []) {
  const paras = String(text)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  // G4 (search plan, 2026-10-11): an entry filed with a `sources` array shows those deep links as
  // the Sources list, in place of the body's "Sources:" line, which stays in the data because the
  // amend path and the app both rely on it. With no "Sources:" line the list closes the body.
  // An entry with no array renders exactly as before.
  const list = sources.length ? sourcesList(sources) : "";
  let placed = false;
  const html = paras.map((p) => {
    if (isSourcesPara(p)) {
      if (list && !placed) { placed = true; return list; }
      if (list) return "";
      return `<p class="article__sources">${sourcesAwareParagraph(p)}</p>`;
    }
    return `<p>${noteLinked(linkNoteSources(sourcesAwareParagraph(p, STORY_TITLES)))}</p>`;
  }).filter(Boolean);
  if (list && !placed) html.push(list);
  return html.join("\n        ");
}

// The Sources list: outlet, linked to the article itself, and the article's date when filed.
// Only https links are rendered as links; anything else prints as plain text (G4 warns on it).
function sourcesList(sources) {
  const items = sources.map((s) => {
    const name = /^https:\/\//.test(s.url) ? `<a href="${escAttr(s.url)}" rel="noopener">${esc(s.outlet)}</a>` : esc(s.outlet);
    const when = /^\d{4}-\d{2}-\d{2}/.test(String(s.published || "")) ? `, ${esc(longDate(String(s.published).slice(0, 10)))}` : "";
    return `<li>${name}${when}</li>`;
  });
  return `<p class="article__sources">Sources:</p>
        <ul class="article__sources">${items.join("")}</ul>`;
}

// G6: once a time-bound entry's `expires` date has passed, the page says so at the top and points
// at the standing answer when there is one, else at the lane. Plan 1.4's own line.
function expiryLine(entry, section) {
  if (!isExpired(entry, TODAY)) return "";
  const kind = section.laneKey === "questions" ? "answer" : "story";
  const g = LIVING.evergreenTarget(entry.evergreen, `${section.base}${entrySeg(entry)}/`);
  const to = g
    ? `Current answer: <a href="${escAttr(g.href)}">${esc(g.title)}</a>`
    : `Latest: <a href="${escAttr(section.base)}">${esc(section.label)}</a>`;
  return `
        <p class="article__evergreen">This ${kind} was for ${esc(longDate(entry.expires))}. ${to}</p>`;
}

/* ---------- meta description (search plan G11, 2026-10-04) ----------
   E19 (2026-09-24) stopped padding short deks with the head of the body and cutting the join
   mid-word. It still cut a long dek at a clause or a word and appended "…", and 42 of the 318
   indexable dated pages shipped that way. G11 is the plan's one labelled exception to "no bulk meta
   rewrites": it rebuilds every dated description from sentences the page already shows, with no
   new wording.
     - the dek alone when it is 155 characters or under;
     - over 155, the longest run of whole dek sentences that fits;
     - when that run is a fragment under 50 characters, the body's first sentence is appended, but
       only when the whole sentence fits;
     - never an ellipsis.
   The rule itself is sentenceDescription() in scripts/shared/page-shell.mjs, shared with
   clampDescription(), so the two families cannot drift. */
function metaDescription(dek, body = "") {
  const firstPara = String(body).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)[0] || "";
  return sentenceDescription(dek, DESC_MAX, { then: firstPara });
}

// tests-by-assertion: exercise the helper at module load so a regression fails the build.
(function selfTestMetaDescription() {
  const shortDek = "Fernandes the name. Not the only one.";
  if (metaDescription(shortDek, "A body sentence that must not be appended.") !== shortDek) throw new Error("metaDescription self-test: a dek of 155 or under must pass through alone");
  const s1 = "First sentence runs to a sensible length and stops cleanly here.";
  const s2 = "Second sentence also stops cleanly and still fits under the cap.";
  const s3 = "Third sentence would push the whole thing well past one hundred and fifty-five characters.";
  const bySentence = metaDescription(`${s1} ${s2} ${s3}`);
  if (bySentence !== `${s1} ${s2}`) throw new Error(`metaDescription self-test: long dek should end on the last full sentence, got ${JSON.stringify(bySentence)}`);
  const abbrev = metaDescription("The 2026 FedEx Cup playoffs begin on Thursday 13 August at the FedEx St. Jude Championship in Memphis, with the top 70 in the standings. One has already withdrawn from it.");
  if (/\bSt\.$/.test(abbrev)) throw new Error(`metaDescription self-test: a full stop after "St" is not a sentence end, got ${JSON.stringify(abbrev)}`);
  const fragment = metaDescription(`A right knee injury. ${"Jannik Sinner has withdrawn from the Cincinnati Open ".repeat(3).trim()}.`, "Sinner pulled out on Monday.\n\nA second paragraph.");
  if (fragment !== "A right knee injury. Sinner pulled out on Monday.") throw new Error(`metaDescription self-test: a fragment takes the body's first sentence when the whole of it fits, got ${JSON.stringify(fragment)}`);
  const number = metaDescription("Manchester United announced the highest attendance anywhere in English football this season when the club counted 74,310 people through the turnstiles for the derby against Manchester City at Old Trafford in the rain");
  if (/\b74$/.test(number)) throw new Error(`metaDescription self-test: the comma inside a number is not a clause break, got ${JSON.stringify(number)}`);
  for (const t of [shortDek, bySentence, abbrev, fragment, number]) if (/…$/.test(metaDescription(t))) throw new Error(`metaDescription self-test: never an ellipsis, got ${JSON.stringify(t)}`);
})();

/* ---------- Answer Desk: the direct answer, used verbatim in both the page and the schema ----------
   The sport question lanes (/nfl/questions/<date>/ and friends) ARE a question and its answer, so
   they carry FAQPage alongside NewsArticle — the shape scripts/build-glossary-pages.mjs already
   uses, and the one family Google has rewarded. Same discipline as the glossary: the string used as
   acceptedAnswer is a string the page shows, in the order it shows it, so an answer engine reads
   exactly what a reader reads. The answer is the entry's dek followed by the first paragraph of the
   body; sentences are added whole and the answer stops once the next one would pass
   ANSWER_MAX_WORDS, so it is never cut mid-sentence (the glossary's winning answers run 40 to 60
   words, and a direct answer that trails off reads as broken to both a reader and a parser). */
const ANSWER_MAX_WORDS = 70;
/* The sentences come from scripts/shared/sentences.mjs (code review 2026-09-25). The regex splitter
   that used to sit here dropped any text before a full stop with no space after it, so "per
   NFL.com." shipped as "com." and "James Pearce Jr., the Atlanta Falcons edge rusher" lost the name:
   25 of 145 answer pages put words in acceptedAnswer that the page does not show, which is the one
   thing this block exists to prevent. The shared splitter is lossless, and a full stop after an
   abbreviation or an initial does not end a sentence there, so the word cap cannot stop an answer
   at "the FedEx St." either. Its header has the full account. */
function questionAnswer(dek, body) {
  const firstPara = String(body).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)[0] || "";
  const kept = [];
  let words = 0;
  for (const part of [String(dek).trim(), firstPara]) {
    for (const raw of sentences(part)) {
      const s = raw.trim();
      if (!s) continue;
      const n = s.split(/\s+/).length;
      if (kept.length && words + n > ANSWER_MAX_WORDS) return kept.join(" ");
      kept.push(s);
      words += n;
    }
  }
  return kept.join(" ");
}

// tests-by-assertion, same convention as metaDescription above: a regression fails the build.
(function selfTestQuestionAnswer() {
  const short = questionAnswer("The Eagles paid up. Here is why.", "Because the market moved first.\n\nA second paragraph that must not appear.");
  if (short !== "The Eagles paid up. Here is why. Because the market moved first.") {
    throw new Error(`questionAnswer self-test: dek + first paragraph expected, got ${JSON.stringify(short)}`);
  }
  const oversized = questionAnswer("Short standfirst.", `${"word ".repeat(80).trim()}.`);
  if (oversized !== "Short standfirst.") {
    throw new Error("questionAnswer self-test: an oversized sentence should be dropped whole, never cut mid-sentence");
  }
  // The shapes that broke the old splitter, each from a filed answer (code review 2026-09-25). Every
  // answer must equal what is expected, must be a prefix of the dek plus the first paragraph (so no
  // text is dropped or invented), and must not end on an abbreviation's full stop.
  const firstPara = (body) => String(body).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)[0] || "";
  const check = (label, dek, body, expected) => {
    const got = questionAnswer(dek, body);
    if (got !== expected) throw new Error(`questionAnswer self-test (${label}): expected ${JSON.stringify(expected)}, got ${JSON.stringify(got)}`);
    if (!`${dek.trim()} ${firstPara(body)}`.replace(/\s+/g, " ").startsWith(got.replace(/\s+/g, " "))) {
      throw new Error(`questionAnswer self-test (${label}): the answer carries text the page does not show, ${JSON.stringify(got)}`);
    }
    if (got.endsWith(".") && abbreviationStop(got, got.length - 1)) {
      throw new Error(`questionAnswer self-test (${label}): the answer ends on an abbreviation, ${JSON.stringify(got)}`);
    }
  };
  const nflDek = "The Seattle Seahawks beat the New England Patriots 13-10 at Lumen Field.";
  const nflPara = "The Seattle Seahawks won the season opener, per NFL.com. New England led 10-0 in the third quarter before Seattle scored the last 13 points, per NFL.com and Yahoo Sports.";
  check("NFL.com", nflDek, `${nflPara}\n\nA second paragraph that must not appear.`, `${nflDek} ${nflPara}`);
  const jrDek = "The Atlanta Falcons edge rusher was suspended eight games. He did not appeal.";
  const jrPara = "James Pearce Jr., the Atlanta Falcons edge rusher, is suspended for the first eight games of the 2026 NFL season.";
  check("Jr.", jrDek, jrPara, `${jrDek} ${jrPara}`);
  const initialsDek = "Four major champions are in the field.";
  const initialsPara = "The list takes in Rory McIlroy, Wyndham Clark, J.J. Spaun and Gary Woodland.";
  check("J.J.", initialsDek, initialsPara, `${initialsDek} ${initialsPara}`);
  const decimalDek = "Yes. The sale is done.";
  const decimalPara = "The purchase of the Seattle Seahawks closed at 9.612 billion dollars on Thursday 3 September.";
  check("9.612", decimalDek, decimalPara, `${decimalDek} ${decimalPara}`);
  // 48 words of standfirst leave room for "The playoffs open ... at the FedEx St." (59 words) but not
  // for the whole sentence (79), so the sentence goes whole and the answer is the standfirst alone.
  const capDek = `${"The standings decide who plays on ".repeat(8).trim()}.`;
  const capPara = "The playoffs open on Thursday 13 August at the FedEx St. Jude Championship in Memphis, and the top 50 in the standings after that week go on to the BMW Championship.";
  check("St. at the cap", capDek, capPara, capDek);
})();

function schema(entry, url, label, parentUrl, faq, images, sources = []) {
  const graph = [
    {
        // Daily desk entries are timely news, so NewsArticle (long reads in build-content.mjs
        // stay Article). Both dates come from the entry's own fields (search plan G10,
        // 2026-10-04): datePublished is publishedAt, stamped by the commit script, and
        // dateModified is updatedAt, stamped only by an amend that appended a dated correction,
        // update or revision note. An entry nobody amended keeps dateModified equal to
        // datePublished, so a page can never look fresher than it is. See
        // scripts/shared/entry-dates.mjs for the fallbacks.
        "@type": "NewsArticle",
        headline: entry.headline,
        description: entry.dek,
        datePublished: publishedAt(entry),
        dateModified: modifiedAt(entry),
        isAccessibleForFree: true,
        inLanguage: "en-GB",
        // The ARCHV Desk, not a named person (Decision 1, approved by the founder 2026-09-23; search
        // plan 3.1). These entries are drafted and published by the desks with no person reading
        // them first, so a Person author would claim work nobody did. author and publisher both
        // point at the one Organization node (ORG_NODE in scripts/shared/page-shell.mjs), which
        // this graph carries in full below so the @id resolves on the page itself. The visible
        // byline in render() says the same thing. The Person byline is kept for pieces Joseph wrote.
        author: ORG_REF,
        publisher: ORG_REF,
        // The generated share cards, both crops (1.91:1 og.png and 16:9 og-wide.png), as an
        // array of absolute URLs. NEVER the entry headshot: that file is 240x240, which fails
        // Google News's large-image minimums and misrepresents the page's share art (defect
        // fixed 2026-08-06 — image previously pointed at the headshot). Falls back to the
        // site-wide /og.jpg only when card generation failed for this entry.
        image: images,
        // Derived from the entry's own words by src/lib/readTime.ts, the same helper that prints
        // "N min read" in the meta line below and on every card that links here, so the page and
        // its structured data can never quote a reader two different numbers.
        wordCount: wordCount(entry.dek, entry.body),
        timeRequired: readDuration(entry.dek, entry.body),
        mainEntityOfPage: url,
        // G4: the deep links the page lists, as citation. Absent when the entry has none.
        ...(sources.length ? {
          citation: sources.map((s) => ({
            "@type": "CreativeWork",
            name: s.outlet,
            url: s.url,
            ...(/^\d{4}-\d{2}-\d{2}/.test(String(s.published || "")) ? { datePublished: String(s.published) } : {}),
          })),
        } : {}),
      },
  ];

  // FAQPage, question lanes only (SEO/AEO audit fix 2, 2026-07-28). Same block the glossary
  // emits, and placed before BreadcrumbList for the same reason it is there: the question and
  // its answer are what the page is, the breadcrumb only says where it sits. `faq.question` is
  // the entry headline verbatim, which is also the page's H1, so the schema never claims a
  // question the page does not visibly ask. (A second, visible copy of the question as an H2
  // opened the body until 2026-09-12; it repeated the h1 word for word and was dropped.) Football lanes pass no faq and their
  // emitted JSON is byte-identical to before.
  if (faq) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        },
      ],
    });
  }

  graph.push(ORG_NODE);

  graph.push({
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: label, item: parentUrl },
      { "@type": "ListItem", position: 3, name: entry.headline, item: url },
    ],
  });

  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

/* ---------- per-article OG share cards (renderCard: satori + resvg) ----------
   TWO unique cards per canonical article: og.png at 1200x630 (1.91:1, the OG standard, and the
   one og:image / twitter:image reference) and og-wide.png at 1200x675 (16:9, referenced from the
   NewsArticle JSON-LD image array alongside og.png). Same design at both sizes: the wide card
   puts its extra 45px into vertical padding, so the inner layout never re-wraps and nothing
   clips. If generation fails for an entry the page falls back to the static /og.jpg and the
   build carries on.

   RE-ARTED ON THE WHITE SYSTEM, phase 2B. The card was navy, cream and gold while the page it
   opens has been white since phase 2A, so a link previewed in a feed as one publication and
   opened as another. It is now the article page's own furniture at share size: white ground, the
   accent hairline across the top, the kicker in accent ink, the headline in Anton and uppercase
   exactly as the page sets its own h1, and the wordmark as the masthead draws it. Palette and
   fonts come from scripts/shared/card-brand.mjs.

   The renderer itself moved to scripts/shared/page-card.mjs on 2026-10-12, unchanged, so the
   long reads, explainers and glossary entries draw their own cards from the same code. This
   wrapper keeps the article call site as it was: lane label and date as the kicker, the
   headline, and the same art the page shows (entryArt: filed image, banked portrait, club
   badge, nothing). */
async function ogCard(entry, laneLabel, height = 630, art = undefined) {
  // shareArt(): a share card leaves the site, so a photographed player's card carries his
  // illustration, never the Commons photo (founder ruling, 21 Nov 2026; check-photo-wall.mjs).
  const resolved = shareArt(art === undefined ? entryArt(entry) : art);
  return pageCard({
    kicker: `${laneLabel} · ${longDate(entry.date)}`,
    headline: entry.headline,
    artPath: resolved ? join(ROOT, "public", resolved.src.replace(/^\//, "")) : null,
  }, height);
}

// The share-row script embeds this page's own url/title, so - unlike masthead()/posthogSnippet()
// - it is NOT identical across pages: its CSP hash must be computed per page, at generation time,
// from this exact string (verified: two entries with different headlines produce different hashes).
function shareScriptTag(url, headline) {
  return `<script>
    (function () {
      var url = ${JSON.stringify(url).replace(/</g, "\\u003c")};
      var title = ${JSON.stringify(headline).replace(/</g, "\\u003c")};
      var ph = function (ev) { if (window.posthog) posthog.capture(ev, { url: url }); };
      var native = document.getElementById('share-native');
      if (native && navigator.share) {
        native.hidden = false;
        native.addEventListener('click', function () {
          ph('share_native');
          navigator.share({ title: title, url: url }).catch(function () {});
        });
      }
      var x = document.getElementById('share-x');
      if (x) x.addEventListener('click', function () { ph('share_x'); });
      var copy = document.getElementById('share-copy');
      if (copy) copy.addEventListener('click', function () {
        if (!(navigator.clipboard && navigator.clipboard.writeText)) return;
        navigator.clipboard.writeText(url).then(function () {
          ph('share_copy');
          copy.textContent = 'Copied';
          setTimeout(function () { copy.textContent = 'Copy link'; }, 1500);
        }, function () {});
      });
    })();
  </script>`;
}

/* ---------- after the story (declutter, 2026-09-12) ----------
   Two modules follow the last paragraph and nothing else: the app download block (the inline
   Dispatch email capture until the Dispatch paused; swapped 2026-10-12), then one "More from"
   block of three one-line links. The block itself (appCtaBlock() and its styles) lives in
   scripts/shared/page-shell.mjs so the glossary can reuse it rather than copy it.

   Removed in the same pass, with the reasons, so nobody puts them back by accident:
   - the read ladder and its per-page inline script (shown 148 times in 28 days, clicked twice in
     90; its CSP hash went with it);
   - the rights notice box, which repeated the footer's legal line word for word;
   - the previous/next row and the Home / "More <lane>" row, the fourth and fifth routes on the
     page to the lane front;
   - the visible breadcrumb above the eyebrow, which named the lane a third time and on football
     pages linked a homepage anchor rather than the lane. BreadcrumbList stays in the JSON-LD. */
function render(entry, section, hasCard, hasWide, moreFrom, decision) {
  const lane = section; // section carries label/seoSuffix/anchor/base/sportKey/laneKey
  // The Answer Desk lanes (NFL, F1, tennis, golf, basketball, baseball) file a question as the headline and
  // its answer as the body. Those two facts drive the FAQPage block; the three football lanes file
  // news and take none.
  const faq = section.laneKey === "questions"
    ? { question: entry.headline, answer: questionAnswer(entry.dek, plainOwnLinks(entry.body, STORY_TITLES)) }
    : null;
  const url = `${SITE}${section.base}${entrySeg(entry)}/`;
  const ogImage = hasCard ? `${SITE}${section.base}${entrySeg(entry)}/og.png` : `${SITE}/og.jpg`;
  // JSON-LD image array: both generated crops when they exist. og:image above deliberately
  // stays the single 1200x630 og.png (1.91:1 is the OG standard); the 16:9 variant is offered
  // to the parsers that read schema.org image arrays, not to the share scrapers.
  const schemaImages = hasCard
    ? [ogImage, ...(hasWide ? [`${SITE}${section.base}${entrySeg(entry)}/og-wide.png`] : [])]
    : [`${SITE}/og.jpg`];
  const xIntent = `https://x.com/intent/post?text=${encodeURIComponent(entry.headline)}&url=${encodeURIComponent(url)}&via=thearchvfc`;
  const shareScript = shareScriptTag(url, entry.headline);
  const pageCsp = cspMeta({
    scripts: [MASTHEAD_SCRIPT_HASH, POSTHOG_SCRIPT_HASH, scriptHash(extractScriptBody(shareScript))],
    posthog: true,
    // No form on this page family since the Dispatch capture came off (2026-10-12), so
    // form-action is 'self' alone and an injected form has nowhere else to post.
    forms: [],
  });

  // The page's own art. Resolved through entryArt() (phase 2B) rather than reading entry.image
  // directly, so an entry the desk filed without an image still gets the banked portrait of the
  // player it is about, or the club badge, or — on a genuine miss — nothing at all.
  // A Commons photograph draws from its square crop in the same circle, with its credit line
  // under it: author linked to the file page, licence linked to its deed (founder ruling,
  // 21 Nov 2026). The illustration stays the share card's art.
  const art = entryArt(entry);
  const figure = art
    ? art.kind === "photo"
      ? `
      <figure class="article__fig article__fig--photo">
        <img${thumbSrcAttrs(art.square, 96)} alt="${escAttr(art.alt)}" width="96" height="96" loading="eager" decoding="async" />
        ${photoCreditHtml(art, escAttr) ? `<figcaption class="article__credit">${photoCreditHtml(art, escAttr)}</figcaption>` : ""}
      </figure>`
      : `
      <figure class="article__fig">
        <img src="${escAttr(art.src)}" alt="${escAttr(art.alt)}" width="${art.width}" height="${art.height}" loading="eager" decoding="async" />
      </figure>` : "";

  // "More from the <lane>": the three nearest entries in this lane as one-line links, a date
  // kicker and the headline. No dek and no avatar (declutter, 2026-09-12).
  const moreLinks = moreFrom.length
    ? `
      <section class="related" aria-label="More from ${esc(lane.label)}">
        <h2>More from ${esc(lane.label)}</h2>
        <ul class="more-list">
          ${moreFrom
            .map((e) => `<li><a class="more-link" href="${section.base}${entrySeg(e)}/"><span class="more-link__kicker">${esc(e.day)} · ${esc(longDate(e.date))}</span>${esc(e.headline)}</a></li>`)
            .join("\n          ")}
        </ul>
        <a class="related__all" href="${section.base}">All ${esc(lane.label)} stories &rarr;</a>
      </section>` : "";

  return `${documentShell({
  // Search-only title: the entry's seoTitle (the answer) when the desk filed one, else the old
  // headline + entity suffix path, byte-identical for every entry filed before 2026-09-11.
  title: answerTitle(entry.seoTitle, [entry.headline, lane.seoSuffix, "The ARCHV"]),
  // NOT clampDescription: this family has its own metaDescription() (G11), which returns the
  // standfirst og:description and twitter:description carry, cut at a sentence only past 155. A
  // hand-written short line wins (scripts/data/search-descriptions.json).
  metaDescription: searchDescription(`${section.base}${entrySeg(entry)}/`, entry.dek) ?? metaDescription(entry.dek, plainOwnLinks(entry.body, STORY_TITLES)),
  description: entry.dek,
  socialTitle: entry.headline,
  // G1 (search plan week 4): noindex,follow when the entry was filed noindex, or when an enforced
  // G6 or G9 rule says so. The URL stays live, crawlable and in sitemap.xml.
  robots: decision.index ? ROBOTS_INDEXABLE : ROBOTS_NOINDEX_FOLLOW,
  canonical: url,
  ogUrl: url,
  ogType: "article",
  // This entry's OWN 1200x630 card when satori made one, the site-wide /og.jpg when it did
  // not. A card failure logs and falls back rather than failing the build, so both are live.
  ogImage,
  // Per-page CSP: the share-row script embeds this page's url, so its hash is not constant
  // across the family, and form-action is narrowed to 'self' (no form on the page).
  csp: pageCsp,
  jsonLd: schema(entry, url, lane.label, `${SITE}${lane.parent}`, faq, schemaImages, entrySources(entry)),
  extraHead: [APP_CTA_STYLES],
})}
<body>
  ${masthead(section.sportKey)}
  ${deskNav(section.laneKey, section.sportKey)}
  <main class="wrap" id="main">
    <article class="article">
      <p class="article__eyebrow">${esc(lane.label)} · ${esc(entry.day)}</p>
      <h1>${esc(entry.headline)}</h1>
      <p class="article__byline">${esc(DESK_BYLINE)} · <a href="${escAttr(HOW_MADE_PATH)}">How this desk works</a></p>
      <p class="article__disclosure">${esc(DESK_DISCLOSURE)}</p>
      <p class="article__meta">${esc(longDate(entry.date))}${wasUpdated(entry) ? ` &middot; Updated ${esc(longDate(modifiedAt(entry).slice(0, 10)))}` : ""} &middot; ${esc(readLabel(entry.dek, entry.body))}</p>
      <div class="share" aria-label="Share this article">
        <button class="btn btn--ghost" id="share-native" type="button" hidden>Share</button>
        <a class="btn btn--ghost" id="share-x" href="${escAttr(xIntent)}" target="_blank" rel="noopener noreferrer">Share on X</a>
        <button class="btn btn--ghost" id="share-copy" type="button">Copy link</button>
      </div>${figure}
      <div class="article__body">${expiryLine(entry, section)}${forwardLine(section, entry)}
        <p><strong>${esc(entry.dek)}</strong></p>
        ${bodyHtml(entry.body, entrySources(entry))}${evergreenLink(entry, `${section.base}${entrySeg(entry)}/`)}
      </div>
      ${appCtaBlock()}${moreLinks}
    </article>
  </main>
  ${footer()}
  ${shareScript}
</body>
</html>
`;
}

/* ---------- G10 census, warn-only ---------- */
dateFieldReport(sections.flatMap((s) => s.days), "[build-article-pages]");

/* ---------- week 4 gates census (G1, G4, G5, G6, G9), warn-only ----------
   One line per rule with a count, then the entries filed from today's gates onward by name. An
   entry filed before 2026-10-11 carries none of the new fields, so the field census is reported
   as a count and never listed: listing 321 old pages would bury the line that matters. Nothing
   here can fail the build (plan §6). */
const GATES_FROM = "2026-10-11";
const census = { noindex: [], warn: [], g4: [], g5: [], g6: [] };
const decisions = new Map();
for (const section of sections) {
  for (const entry of section.days) {
    const id = `${section.base}${entrySeg(entry)}/`;
    // Search plan item (a): a page on the staged retroactive list (plan 1.2) is noindex,follow
    // whatever its own fields say. It keeps its sitemap row below.
    const retro = retroNoindex(id);
    const d = retro
      ? { index: false, reasons: [`retro noindex batch ${retro.batch}, ${retro.date} (plan 1.2)`], warnOnly: false }
      : indexDecision(entry, TODAY, section.sportKey);
    decisions.set(entry, d);
    if (!d.index) census.noindex.push(`${id} (${d.reasons.join("; ")})`);
    else if (d.reasons.length) census.warn.push(`${id} (${d.reasons.join("; ")})`);
    if (entry.date < GATES_FROM) continue;
    const s = sourceProblems(entry, section.sportKey);
    if (s.length) census.g4.push(`${id} (${s.join("; ")})`);
    const t = tierProblems(entry, section.laneKey, section.sportKey);
    if (t.length) census.g5.push(`${id} (${t.join("; ")})`);
    if (needsExpiry(entry) && !entry.expires) census.g6.push(`${id} (time-bound headline or standfirst, no expires)`);
  }
}
const show = (label, list) => {
  if (!list.length) return;
  console.warn(`[build-article-pages] WARN ${label}: ${list.length}`);
  for (const line of list.slice(0, 20)) console.warn(`  ${line}`);
  if (list.length > 20) console.warn(`  ... and ${list.length - 20} more`);
};
retroNoindexReport("build-article-pages", (p) => !p.startsWith("/duel/"));
console.log(`[build-article-pages] gates (warn-only: ${!GATES_ENFORCE}): ${census.noindex.length} noindex, ${census.warn.length} would-be noindex once enforced`);
show("G1/G6/G9 would be noindex once enforced", census.warn);
show("G4 sources", census.g4);
show("G5 tier", census.g5);
show("G6 expiry", census.g6);
if (census.noindex.length) for (const line of census.noindex.slice(0, 20)) console.log(`  noindex ${line}`);

/* ---------- write pages ---------- */
let count = 0;
let cards = 0;
let wideCards = 0;
let retroDropped = 0;
const urls = [];
for (const section of sections) {
  // dist path segments from the section base: "/desk/transfer/" -> ["desk","transfer"];
  // "/nfl/questions/" -> ["nfl","questions"]. Football is byte-identical to the old join.
  const relParts = section.base.split("/").filter(Boolean);
  const lane = section;
  for (let i = 0; i < lane.days.length; i++) {
    const entry = lane.days[i];
    const dir = join(OUT, ...relParts, ...entrySeg(entry).split("/"));
    mkdirSync(dir, { recursive: true });

    // Per-article OG cards, both crops; a failure never breaks the build, the page just keeps
    // /og.jpg. The wide card is tried independently so a one-off failure there still leaves the
    // standard og.png as og:image and in the JSON-LD image array.
    let hasCard = false;
    let hasWide = false;
    try {
      const png = await ogCard(entry, lane.label);
      writeFileSync(join(dir, "og.png"), png);
      hasCard = true;
      cards++;
    } catch (err) {
      console.warn(`[build-article-pages] og card failed for ${section.sportKey}/${section.laneKey}/${entry.date} (${entry.headline}): ${err && err.message ? err.message : err}`);
    }
    if (hasCard) {
      try {
        const wide = await ogCard(entry, lane.label, 675);
        writeFileSync(join(dir, "og-wide.png"), wide);
        hasWide = true;
        wideCards++;
      } catch (err) {
        console.warn(`[build-article-pages] og-wide card failed for ${section.sportKey}/${section.laneKey}/${entry.date} (${entry.headline}): ${err && err.message ? err.message : err}`);
      }
    }

    // "More from the lane": lane.days is newest-first (see src/data/*.ts), so entries at higher
    // indices are chronologically earlier. Pad from the newer side if the current entry is near
    // the end of the array so the block is never empty/short.
    const older = lane.days.slice(i + 1, i + 4);
    const newer = lane.days.slice(Math.max(0, i - (3 - older.length)), i).reverse();
    const moreFrom = [...older, ...newer].slice(0, 3);

    writeFileSync(join(dir, "index.html"), render(entry, section, hasCard, hasWide, moreFrom, decisions.get(entry)));
    // lastmod is the entry's own last change (G10): updatedAt after an amend, else publishedAt.
    // A noindex page stays here with its real lastmod (G1, plan 1.2): pulling it would remove a
    // discovery path and slow the exclusion. A retro noindex page stays only until its batch's
    // sitemapUntil date (plan 1.2 rows have had their recrawl by then), then drops out.
    if (retroInSitemap(`${section.base}${entrySeg(entry)}/`, TODAY)) {
      urls.push({ loc: `${SITE}${section.base}${entrySeg(entry)}/`, lastmod: modifiedAt(entry), changefreq: "monthly", priority: "0.6" });
    } else retroDropped++;
    count++;
  }
}

/* ---------- sitemap: append to whatever dist/sitemap.xml already exists at this point in the
   build chain (build-content.mjs writes it first; build-day-pages.mjs deliberately adds nothing,
   its legacy URLs being noindex; this script runs last and appends the canonical <lane>/<date>
   article URLs). The read-modify-write, the public/sitemap.xml fallback, the dedupe and the
   trailing-slash rule all live in shared/sitemap.mjs now. */
appendUrls(urls);

/* ---------- answer-title flags: question lanes only, and only entries from 2026-09-11 on, when
   the rule started. Older entries are not the desk's to re-file and flagging all of them would
   bury the one line that matters. */
const RULE_START = "2026-09-11";
const titleFlags = answerTitleFlags(
  sections
    .filter((s) => s.laneKey === "questions")
    .flatMap((s) => s.days.filter((e) => e.date >= RULE_START).map((e) => ({ id: `${s.base}${entrySeg(e)}/`, seoTitle: e.seoTitle }))),
);
if (titleFlags.missing.length) console.warn(`[build-article-pages] answer-title: ${titleFlags.missing.length} question page(s) with no seoTitle: ${titleFlags.missing.join(", ")}`);
if (titleFlags.long.length) console.warn(`[build-article-pages] answer-title: seoTitle over 60 chars: ${titleFlags.long.join(", ")}`);

console.log(`[build-article-pages] wrote ${count} article page(s), ${cards} og card(s) and ${wideCards} og-wide card(s) to ${OUT}/desk/<lane>/<date>/, appended to sitemap`);
if (retroDropped) console.log(`[build-article-pages] ${retroDropped} retro noindex page(s) past their batch's sitemapUntil, left out of sitemap.xml`);
