/* scripts/build-glossary-pages.mjs — emits the football glossary (UNIT 1), an evergreen set of
   answer-engine surfaces:
     dist/glossary/index.html            the hub, listing every term with its one-line answer
     dist/glossary/<slug>/index.html     one page per term (xg, false-9, offside, var)
   Same page shell as scripts/build-lane-pages.mjs and scripts/build-article-pages.mjs (see
   scripts/shared/page-shell.mjs): masthead, brand styles, footer, escaping helpers, CSP helper.
   Entry data lives in scripts/glossary-data.mjs.

   The visible answer paragraph on each entry page is the exact string used as that page's
   FAQPage acceptedAnswer AND DefinedTerm description in the JSON-LD, so an answer engine reads
   the same words it can see. Runs after build-article-pages.mjs (see package.json "build"); it
   does not touch the sitemap — the glossary URLs are added through build-content.mjs's EXTRA_URLS
   allowlist (the single mechanism that assembles dist/sitemap.xml), so each lands exactly once. */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  SITE, esc, escAttr, clampTitle, answerTitle, answerTitleFlags, clampDescription, masthead, footer, documentShell, ROBOTS_INDEXABLE, longDate,
  cspMeta, MASTHEAD_SCRIPT_HASH, POSTHOG_SCRIPT_HASH, NO_SPORT, appCtaBlock, APP_CTA_STYLES,
} from "./shared/page-shell.mjs";
import { glossaryEntries } from "./glossary-data.mjs";
import { writePageCard } from "./shared/page-card.mjs";

// Both inline scripts on this page family (masthead toggle + PostHog loader) are static, no
// per-page interpolation, so one CSP works for the hub and one for every entry page. The entry
// pages carried the inline Dispatch capture from 2026-09-12 and now carry the app download block
// in its place (2026-10-12), which has no form, so theirs narrows form-action to 'self' alone, the
// same rule the article pages follow; the hub has no form and is unchanged.
const PAGE_CSP = cspMeta({ scripts: [MASTHEAD_SCRIPT_HASH, POSTHOG_SCRIPT_HASH], posthog: true });
const ENTRY_CSP = cspMeta({ scripts: [MASTHEAD_SCRIPT_HASH, POSTHOG_SCRIPT_HASH], posthog: true, forms: [] });

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.env.CONTENT_OUT || join(ROOT, "dist");
const HUB_URL = `${SITE}/glossary/`;
const HUB_TITLE = "The ARCHV glossary: football terms, explained";
const HUB_INTRO = "Plain answers to the football questions fans actually search. Every entry defines the term first, then explains how it works.";
// The glossary's parent in every breadcrumb, visible and BreadcrumbList, since 2026-10-20 (founder:
// "Move glossary to football, explained"). The URLs did not move; /explainers/ carries the
// glossary as its #glossary section (build-section-pages.mjs). The same label is the explainers
// crumb in build-content.mjs, build-section-pages.mjs and build-search.mjs; it is spelled out here
// rather than imported because a builder runs its build when imported.
const PARENT_NAME = "Football, explained";
const PARENT_PATH = "/explainers/";

// First sentence of an answer, reused as the entry's meta description and as its one-line
// summary on the hub. Answers are written definition-first, so sentence one is the definition.
function firstSentence(text) {
  const s = String(text).trim();
  const m = s.match(/^.*?[.!?](?=\s|$)/);
  return (m ? m[0] : s).trim();
}

// Looks up each entry's own curated `related` slugs (scripts/glossary-data.mjs) rather than
// listing every other entry — with ten terms now in the set, "every other entry" would put nine
// loosely-related links on every page. Throws on a typo'd slug: a broken related link should
// fail the build, not ship silently.
function relatedList(currentSlug) {
  const bySlug = new Map(glossaryEntries.map((e) => [e.slug, e]));
  const current = bySlug.get(currentSlug);
  const related = (current.related || []).map((slug) => {
    const e = bySlug.get(slug);
    if (!e) throw new Error(`relatedList: "${currentSlug}" lists unknown related slug "${slug}"`);
    return e;
  });
  const items = related
    .map((e) => `<li><a href="/glossary/${e.slug}/">${esc(e.title)}</a></li>`)
    .join("\n            ");
  return `<nav class="related" aria-label="Related terms">
        <h2>Related terms</h2>
        <ul>
            ${items}
          </ul>
      </nav>`;
}

// The one onward link an entry page carries besides its curated related terms (2026-09-12): the
// next entry in glossary-data.mjs order, wrapping from the last back to the first so every page
// has one. Search lands on these pages more than any other family, and before this they ended in
// three related links and the footer.
function nextTerm(currentSlug) {
  const i = glossaryEntries.findIndex((e) => e.slug === currentSlug);
  const next = glossaryEntries[(i + 1) % glossaryEntries.length];
  if (!next || next.slug === currentSlug) return "";
  return `
      <p class="glossary__next"><a href="/glossary/${escAttr(next.slug)}/">Next term: ${esc(next.title)} &rarr;</a></p>`;
}

function entrySchema(entry, url, image) {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "DefinedTerm",
        name: entry.title,
        description: entry.answer,
        url,
        // The entry's own share card (2026-10-12), or /og.jpg when it failed: the same URL as
        // og:image, so a crawler and a social preview see one picture.
        image,
        inDefinedTermSet: { "@type": "DefinedTermSet", name: "The ARCHV football glossary", url: HUB_URL },
      },
      // dateModified from the entry's own `updated` date (search plan 3.5 and G10, 2026-10-04),
      // never the build date. An entry without one carries no WebPage node, as before.
      ...(entry.updated ? [{ "@type": "WebPage", "@id": `${url}#webpage`, url, name: entry.title, dateModified: entry.updated }] : []),
      {
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: entry.question,
            acceptedAnswer: { "@type": "Answer", text: entry.answer },
          },
        ],
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: PARENT_NAME, item: `${SITE}${PARENT_PATH}` },
          { "@type": "ListItem", position: 3, name: "Glossary", item: HUB_URL },
          { "@type": "ListItem", position: 4, name: entry.title, item: url },
        ],
      },
    ],
  }).replace(/</g, "\\u003c");
}

function renderEntry(entry, hasCard = false) {
  const url = `${SITE}/glossary/${entry.slug}/`;
  const ogImage = hasCard ? `${url}og.png` : `${SITE}/og.jpg`;
  const description = entry.seoDescription || clampDescription(firstSentence(entry.answer));
  const socialTitle = `${entry.title} · The ARCHV`;
  const depth = entry.depth.map((p) => `<p>${esc(p)}</p>`).join("\n        ");
  // Item (d), glossary deepening (2026-11-30): an optional dated revision appended after depth.
  const rev = entry.revision;
  const revision = rev
    ? [
        `<p class="article__meta">${esc(rev.note)}</p>`,
        ...rev.cases.flatMap((c) => [`<h3>${esc(c.q)}</h3>`, ...c.paras.map((p) => `<p>${esc(p)}</p>`)]),
        `<h3>Sources</h3>`,
        `<ol class="glossary__sources">${rev.sources.map((x) => `<li><a href="${escAttr(x.url)}" rel="noopener">${esc(x.label)}</a></li>`).join("")}</ol>`,
      ].join("\n        ")
    : "";

  return `${documentShell({
  // `seoTitle` (the answer, under 60) when the entry carries one; the question otherwise. The
  // visible <h2> and the FAQPage question stay `question`, which also matches the homepage FAQ.
  title: answerTitle(entry.seoTitle, [entry.question, "The ARCHV glossary"]),
  // `description` is already short where it is built, above.
  metaDescription: description,
  description,
  socialTitle,
  robots: ROBOTS_INDEXABLE,
  canonical: url,
  ogUrl: url,
  ogType: "article",
  ogImage,
  csp: ENTRY_CSP,
  // entrySchema() already returns a serialised, <-escaped string.
  jsonLd: entrySchema(entry, url, ogImage),
  extraHead: [APP_CTA_STYLES],
})}
<body>
  ${masthead(NO_SPORT)}
  <main class="wrap" id="main">
    <article class="glossary">
      <p class="breadcrumb"><a href="/">The ARCHV</a> / <a href="${PARENT_PATH}">${esc(PARENT_NAME)}</a> / <a href="/glossary/">Glossary</a> / ${esc(entry.title)}</p>
      <p class="lane__eyebrow">The ARCHV glossary</p>
      <h1>${esc(entry.title)}</h1>
      <h2 class="glossary__q">${esc(entry.question)}</h2>${entry.updated ? `
      <p class="article__meta">Last updated ${esc(longDate(entry.updated))}</p>` : ""}
      <div class="article__body">
        <p class="glossary__answer">${esc(entry.answer)}</p>
        ${depth}
        ${revision}
      </div>
      ${appCtaBlock()}${nextTerm(entry.slug)}
      ${relatedList(entry.slug)}
    </article>
  </main>
  ${footer()}
</body>
</html>
`;
}

function hubCard(entry) {
  return `<li><a class="glossary-card" href="/glossary/${entry.slug}/"><span class="glossary-card__term">${esc(entry.title)}</span><span class="glossary-card__one">${esc(firstSentence(entry.answer))}</span></a></li>`;
}

function renderHub() {
  const cards = glossaryEntries.map(hubCard).join("\n        ");
  const schema = JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: "The ARCHV glossary",
        description: HUB_INTRO,
        url: HUB_URL,
        inLanguage: "en-GB",
        isPartOf: { "@type": "WebSite", name: "The ARCHV", url: `${SITE}/` },
      },
      {
        "@type": "ItemList",
        name: "The ARCHV football glossary",
        itemListElement: glossaryEntries.map((e, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: e.title,
          url: `${SITE}/glossary/${e.slug}/`,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: PARENT_NAME, item: `${SITE}${PARENT_PATH}` },
          { "@type": "ListItem", position: 3, name: "Glossary", item: HUB_URL },
        ],
      },
    ],
  }).replace(/</g, "\\u003c");

  return `${documentShell({
  title: HUB_TITLE,
  // Neither the title nor the intro goes through the length guards here, and both have
  // always shipped that way: they are standing copy written to length by hand.
  metaDescription: HUB_INTRO,
  description: HUB_INTRO,
  socialTitle: "The ARCHV glossary",
  robots: ROBOTS_INDEXABLE,
  canonical: HUB_URL,
  ogUrl: HUB_URL,
  ogType: "website",
  ogImage: `${SITE}/og.jpg`,
  // og:image with no twitter:image, as this page has always shipped. The entry pages beside
  // it do emit twitter:image, so this reads as an oversight rather than a decision; it is
  // preserved rather than fixed in passing. Same case as the standards page.
  twitterImage: false,
  csp: PAGE_CSP,
  jsonLd: schema,
})}
<body>
  ${masthead(NO_SPORT)}
  <main class="wrap wrap--wide" id="main">
    <section class="glossary">
      <p class="breadcrumb"><a href="/">The ARCHV</a> / <a href="${PARENT_PATH}">${esc(PARENT_NAME)}</a> / Glossary</p>
      <p class="lane__eyebrow">Football, explained</p>
      <h1>The glossary</h1>
      <p class="lane__lede">${esc(HUB_INTRO)}</p>
      <ul class="glossary__list" aria-label="Glossary terms">
        ${cards}
      </ul>
    </section>
  </main>
  ${footer()}
</body>
</html>
`;
}

/* ---------- write pages ---------- */
mkdirSync(join(OUT, "glossary"), { recursive: true });
writeFileSync(join(OUT, "glossary", "index.html"), renderHub());
let count = 0;
// Each entry's own 1200x630 card (2026-10-12): the page eyebrow over the entry's question, which
// fills the card where a two-word term would leave it mostly empty. All of them start at once so
// resvg paints them in parallel (see writePageCard in shared/page-card.mjs). A failure logs and
// that page keeps /og.jpg; it never fails the build. The hub keeps /og.jpg.
for (const entry of glossaryEntries) mkdirSync(join(OUT, "glossary", entry.slug), { recursive: true });
const entryCards = await Promise.all(glossaryEntries.map((entry) =>
  writePageCard(join(OUT, "glossary", entry.slug), { kicker: "The ARCHV glossary", headline: entry.question }, `/glossary/${entry.slug}/`)));
const cards = entryCards.filter(Boolean).length;
for (const [i, entry] of glossaryEntries.entries()) {
  const dir = join(OUT, "glossary", entry.slug);
  writeFileSync(join(dir, "index.html"), renderEntry(entry, entryCards[i]));
  count++;
}

// G10 (2026-10-04), warn-only: an entry with no `updated` date carries no dateModified and no sitemap
// lastmod. The build never fails on it.
const undated = glossaryEntries.filter((e) => !/^\d{4}-\d{2}-\d{2}$/.test(String(e.updated || "")));
if (undated.length) console.warn(`[build-glossary-pages] G10 (warn-only): ${undated.length} entr${undated.length === 1 ? "y has" : "ies have"} no updated date: ${undated.map((e) => e.slug).join(", ")}`);

// Answer-title flags (2026-09-11): every glossary entry is an answer page, so all of them count.
const titleFlags = answerTitleFlags(glossaryEntries.map((e) => ({ id: `/glossary/${e.slug}/`, seoTitle: e.seoTitle })));
if (titleFlags.missing.length) console.warn(`[build-glossary-pages] answer-title: ${titleFlags.missing.length} of ${glossaryEntries.length} entries have no seoTitle yet`);
if (titleFlags.long.length) console.warn(`[build-glossary-pages] answer-title: seoTitle over 60 chars: ${titleFlags.long.join(", ")}`);

console.log(`[build-glossary-pages] wrote the glossary hub + ${count} entry page(s) and ${cards} og card(s) to ${OUT}/glossary/`);
