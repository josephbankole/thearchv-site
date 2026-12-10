/* render.mjs: pure HTML renderers for the Wire and the table blocks, used by
   build-daily-pages.mjs (/wire/, /tables/) and build-sport-pages.mjs (the per-sport strip).
   Calm by construction: no images, no logos, no crests, no relative times, no "live", nothing
   that moves. One licensed exception (founder ruling, 21 Nov 2026): the Premier League table's
   title carries the Premier League logo, 24px, beside the words, through plLogo() in
   scripts/shared/logos.mjs and only while its THIRD_PARTY_LOGOS switch is on. Nothing in the Wire
   ever carries a logo, and check-wire-links.mjs allows that one <img> in a table title only. Every outbound link opens in a new tab with rel="noopener noreferrer", and its href
   is the feed's own URL, escaped for the attribute and otherwise untouched. A renderer with
   nothing to show returns '' so no empty section ever ships. */
import { esc, escAttr } from "../../shared/page-shell.mjs";
import { plLogo, plNotice } from "../../shared/logos.mjs";
import { crestImg } from "../../shared/crests.mjs";
import { SOURCES, SPORT_KEYS, currentEdition, blockVisible, daysBetween, rankOne, upcomingRows } from "./schema.mjs";

// '' for a date it cannot read: content never throws the build (the sanitiser drops bad dates first).
const fmt = (iso, opts) => {
  const d = new Date(iso + "T00:00:00Z");
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...opts }).format(d);
};
export const editionLabel = (date) => fmt(date, { weekday: "long", day: "numeric", month: "long" });
const dayMonth = (date) => fmt(date, { day: "numeric", month: "short" });
const fullDate = (date) => fmt(date, { day: "numeric", month: "long", year: "numeric" });

export const WIRE_SUBLINE = "Headlines from other newsrooms, picked once a day. One story per source, linked to the publisher.";
export const LEAGUE_LABEL = { nba: "NBA", wnba: "WNBA", boxing: "Boxing", mma: "MMA", nhl: "NHL", pwhl: "PWHL" };
// Sports with two leagues show both, as equals, in a fixed order (basketball NBA then WNBA, combat
// boxing then MMA, hockey NHL then PWHL); any other league keeps its feed position after them.
export const LEAGUE_ORDER = { basketball: ["nba", "wnba"], combat: ["boxing", "mma"], hockey: ["nhl", "pwhl"] };
// Inside every target="_blank" link, for screen readers (WCAG G201); the .visually-hidden rule
// keeps it off the page.
const NEW_TAB = `<span class="visually-hidden"> (opens in a new tab)</span>`;

function itemTime(it) {
  if (!it.publishedDate) return "";
  let label = dayMonth(it.publishedDate);
  if (it.timePrecision === "exact" && it.publishedAt) {
    const t = new Intl.DateTimeFormat("en-GB", { timeZone: SOURCES.editionTimeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(it.publishedAt));
    label += `, ${t} ET`;
  }
  return ` <span aria-hidden="true">&middot;</span> <time datetime="${escAttr(it.publishedDate)}">${esc(label)}</time>`;
}

export function renderWireItem(it, pos) {
  const league = it.league && LEAGUE_LABEL[it.league] ? ` <span aria-hidden="true">&middot;</span> ${esc(LEAGUE_LABEL[it.league])}` : "";
  const note = it.note
    ? `\n        <p class="wire-item__note"><span class="wire-item__note-label">Our note</span> ${esc(it.note)}</p>`
    : "";
  return `<li class="wire-item">
        <p class="wire-item__meta"><span class="wire-item__source">${esc(it.source)}</span>${league}${itemTime(it)}</p>
        <h3 class="wire-item__headline"><a href="${escAttr(it.url)}" target="_blank" rel="noopener noreferrer" data-wire-source="${escAttr(it.sourceId)}" data-wire-sport="${escAttr(it.sport)}" data-wire-pos="${pos}">${esc(it.headline)}${NEW_TAB}</a></h3>${note}
      </li>`;
}

// The edition line. The web never says "today": a static page can outlive its day.
export function renderEditionLine(ed, today) {
  const stale = daysBetween(ed.date, today) > 0 ? ` <span class="wire__stale">No new edition since then.</span>` : "";
  return `<p class="wire__edition">Edition of <time datetime="${escAttr(ed.date)}">${esc(editionLabel(ed.date))}</time>.${stale}</p>`;
}

export const renderWireFooter = () => `<p class="wire__footer">${esc(SOURCES.footer)}</p>`;

/* A sport's rank-1 items, in feed order, with the two-league sports in LEAGUE_ORDER (basketball:
   NBA then WNBA; combat: boxing then MMA; hockey: NHL then PWHL, as equals). The club-tagged
   extras (rank 2 to 6) are for the feed's `recent` block only, so "One story per source" stays true. */
export function wireItemsFor(ed, sportKey) {
  const items = rankOne(ed.items).filter((i) => i.sport === sportKey);
  const order = LEAGUE_ORDER[sportKey];
  if (order) {
    const at = (l) => { const n = order.indexOf(l); return n === -1 ? order.length : n; };
    items.sort((a, b) => at(a.league) - at(b.league)); // stable: same league keeps feed order
  }
  return items;
}

/* The per-sport strip for a sport hub. '' when there is no current edition or no item. */
export function renderWireStrip(wire, sportKey, today) {
  const ed = currentEdition(wire, today);
  if (!ed) return "";
  const items = wireItemsFor(ed, sportKey);
  if (!items.length) return "";
  return `<section class="wire wire--strip" aria-labelledby="wire-title-${escAttr(sportKey)}">
      <h2 id="wire-title-${escAttr(sportKey)}" class="wire__title">The Wire</h2>
      <p class="wire__subline">${esc(WIRE_SUBLINE)}</p>
      ${renderEditionLine(ed, today)}
      <ul class="wire__list">
      ${items.map((it, i) => renderWireItem(it, i + 1)).join("\n      ")}
      </ul>
      ${renderWireFooter()}
      <p class="wire__more"><a href="/wire/#${escAttr(sportKey)}">Every sport on the Wire</a></p>
    </section>`;
}

/* ---------- tables ---------- */

function blockFooter(b) {
  // asOf is the day the data was fetched; through/throughLabel say what it reflects.
  const reflects = b.throughLabel || (b.through ? `Results to ${fullDate(b.through)}` : "");
  const when = `${b.status === "held" ? "Last updated" : "Updated"} ${fullDate(b.asOf)}${reflects ? `. ${reflects}` : ""}`;
  const s = b.source;
  const src = s.url ? `<a href="${escAttr(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.attribution)}${NEW_TAB}</a>` : esc(s.attribution);
  // "Adapted by The ARCHV." only when the attribution does not already credit The ARCHV
  // ("Table computed by The ARCHV."): the change is indicated once (design-final 116-119).
  const adapted = s.adapted && !/\bThe ARCHV\b/.test(s.attribution);
  const lic = s.licence
    ? ` ${adapted ? "Adapted by The ARCHV. " : ""}${s.licenceUrl ? `<a href="${escAttr(s.licenceUrl)}" target="_blank" rel="noopener noreferrer">${esc(s.licence)}${NEW_TAB}</a>` : esc(s.licence)}.`
    : "";
  return `<p class="tblock__foot"><span class="tblock__when">${esc(when)}.</span> ${src}${lic}</p>`;
}

const cell = (v) => (v === null || v === undefined ? "" : esc(String(v)));
const shortWhen = (r) => (r.date ? dayMonth(r.date) : "");

function renderTableRows(b, compact) {
  const grouped = b.rows.some((r) => r.group);
  let rows = b.rows;
  if (compact && b.compactRows) {
    if (grouped) {
      // Grouped tables (NFL divisions, basketball conferences): the top N of each group.
      const count = new Map();
      rows = rows.filter((r) => { const n = (count.get(r.group) || 0) + 1; count.set(r.group, n); return n <= b.compactRows || r.highlight; });
    } else {
      rows = [...rows.slice(0, b.compactRows), ...rows.slice(b.compactRows).filter((r) => r.highlight)];
    }
  }
  const head = b.columns.map((c) => `<th scope="col"${c.align === "end" ? ' class="num"' : ""}>${esc(c.label)}</th>`).join("");
  // Grouped tables get one <tbody> per group, headed by a rowgroup <th>, so a screen reader ties
  // each division or conference to its own rows (a colgroup scope has no column group to apply to).
  let lastGroup = null;
  const body = rows.map((r, i) => {
    let groupRow = "";
    if (grouped && r.group !== lastGroup) {
      lastGroup = r.group;
      groupRow = `${i ? "</tbody>\n        <tbody>\n          " : ""}<tr class="tblock__group"><th scope="rowgroup" colspan="${b.columns.length}">${esc(r.group || "")}</th></tr>\n          `;
    }
    const tds = b.columns.map((c) => {
      if (c.key === "team" || c.key === "name") {
        // The club's Commons crest (crests.mjs, D-2026-11-21b) in front of the name, found by the
        // full name the feed gives; '' when the registry has none or the switch is off.
        const v = compact && r.short ? r.short : r.name;
        return `<td>${crestImg(r.name)}${cell(v)}</td>`;
      }
      const v = r.cells?.[c.key];
      return c.align === "end" ? `<td class="num">${cell(v)}</td>` : `<td>${cell(v)}</td>`;
    }).join("");
    return `${groupRow}<tr${r.highlight ? ' class="is-highlight"' : ""}>${tds}</tr>`;
  }).join("\n          ");
  return `<table class="tblock__table">
        <caption class="visually-hidden">${esc(b.title)}</caption>
        <thead><tr>${head}</tr></thead>
        <tbody>
          ${body}
        </tbody>
      </table>`;
}

function renderMatchRows(b) {
  const items = b.rows.map((r) => {
    const score = b.kind === "results" && Number.isFinite(r.homeScore) && Number.isFinite(r.awayScore) ? `<span class="tblock__score">${r.homeScore} to ${r.awayScore}</span>` : `<span class="tblock__v">v</span>`;
    const meta = [shortWhen(r), r.competition, r.round].filter(Boolean).map(esc).join(" &middot; ");
    return `<li class="tblock__match"><span class="tblock__meta">${meta}</span><span class="tblock__teams"><span>${crestImg(r.home)}${esc(r.home || "")}</span> ${score} <span>${crestImg(r.away)}${esc(r.away || "")}</span></span></li>`;
  });
  return `<ul class="tblock__matches">
        ${items.join("\n        ")}
      </ul>`;
}

function renderEventRows(b) {
  const items = b.rows.map((r) => {
    const place = [r.venue, r.city].filter(Boolean).join(", ");
    const when = [r.date || r.starts, r.ends].filter(Boolean).map(dayMonth).join(" to ");
    const winner = r.winner ? `<span class="tblock__winner">Winner: ${esc(r.winner)}</span>` : "";
    return `<li class="tblock__event"><span class="tblock__teams">${esc(r.name || "")}</span><span class="tblock__meta">${[when, place, r.round].filter(Boolean).map(esc).join(" &middot; ")}</span>${winner}</li>`;
  });
  return `<ul class="tblock__matches">
        ${items.join("\n        ")}
      </ul>`;
}

/* The competition logo beside a table's title: the Premier League standings only (the block's own
   league key, never a guess from the title), '' for everything else or with the switch off. */
const titleLogo = (b) => (b.kind === "standings" && b.league === "premier-league" ? plLogo({ lazy: true }) : "");

export function renderTableBlock(b, { compact = false, today } = {}) {
  if (today && !blockVisible(b, today)) return "";
  // A fixture dated before today is never shown as still to come.
  if (today) b = { ...b, rows: upcomingRows(b, today) };
  let inner;
  if (!b.rows.length) {
    if (!b.emptyText) return "";
    inner = `<p class="tblock__empty">${esc(b.emptyText)}</p>`;
  } else if (b.kind === "standings" || b.kind === "ranking") inner = renderTableRows(b, compact);
  else if (b.kind === "event") inner = renderEventRows(b);
  else inner = renderMatchRows(b);
  return `<section class="tblock" id="tblock-${escAttr(b.id)}" aria-labelledby="tblock-title-${escAttr(b.id)}">
      <h3 class="tblock__title" id="tblock-title-${escAttr(b.id)}">${titleLogo(b)}${esc(b.title)}</h3>${titleLogo(b) ? `
      ${plNotice()}` : ""}
      ${inner}
      ${blockFooter(b)}
    </section>`;
}

/* True when at least one sport has a block that renders: /tables/ is indexable and in the sitemap
   only then (build-daily-pages.mjs, build-content.mjs). */
export const hasVisibleTables = (tables, today) =>
  SPORT_KEYS.some((k) => (tables.sports[k]?.blocks || []).some((b) => renderTableBlock(b, { today }) !== ""));

/* A sport's compact table blocks for its hub. '' when none are visible. */
export function renderTablesStrip(tables, sportKey, today) {
  const blocks = (tables.sports[sportKey]?.blocks || []).map((b) => renderTableBlock(b, { compact: true, today })).filter(Boolean);
  if (!blocks.length) return "";
  return `<section class="tables tables--strip" aria-labelledby="tables-title-${escAttr(sportKey)}">
      <h2 id="tables-title-${escAttr(sportKey)}" class="wire__title">Tables and fixtures</h2>
      ${blocks.join("\n      ")}
      <p class="wire__more"><a href="/tables/#${escAttr(sportKey)}">Full tables</a></p>
    </section>`;
}
