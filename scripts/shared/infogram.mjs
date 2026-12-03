/* scripts/shared/infogram.mjs — pure, render-agnostic helpers for the per-article
   "infogram" story card (INFOGRAM-PLAN.md P2/P3, founder-approved route: AI verifies data,
   DETERMINISTIC code draws the picture — "no AI garbage").

   Imported by BOTH scripts/build-infograms.mjs (which renders the PNGs via satori + resvg)
   AND scripts/build-feed.mjs (which emits the additive feed field only for entries whose PNG
   was actually generated). Keeping the tree / alt / eligibility pure and shared here means the
   two scripts can never disagree about which entries qualify or what the alt says.

   This module deliberately imports NO satori/resvg (only page-shell's pure helpers), so
   build-feed stays lean — the heavy render stack lives in build-infograms.mjs alone.

   The visual language reproduces the three founder-approved mocks in fifa.archv/infogram-mocks/
   (rendered by render-mocks.mjs): navy field + radial gradient, the on-dark horizontal lockup
   (identity of 29 Nov 2026, replacing the mocks' typed THE ARCHV wordmark on 2 Dec 2026), thin
   gold rules, a Fraunces headline, a mono facts row, thearchv.ca footer. This is the "clean
   branded story card" variant of P1's approved template set: it composes ONLY the entry's own
   verified fields (headline, dek, status, date, lane) — no generative image model, no invented
   numbers. Structured infogram blocks (fees, scorelines, stat bars) are P2 desk-authoring work
   that lands later; until an entry carries verified figures worth a card, the story card is the
   approved fallback. */
import { longDate, shortDate } from "./page-shell.mjs";

// ---- brand tokens (locked palette, matches render-mocks.mjs / the OG cards) ----
export const INFOGRAM_NAVY_DEEP = "#071C2B";
export const INFOGRAM_CREAM = "#F2EAD3";
// Muted gold, kept on purpose for the lane label, header rule and headshot ring (approved mocks).
// It sits beside the lockup's #FFD85F; moving it to that yellow is a founder call (review, 2 Dec 2026).
export const INFOGRAM_GOLD = "#C9A14A";
export const INFOGRAM_W = 1080;
export const INFOGRAM_H = 1350;

// A story card needs a headline and a dek to say anything. Everything in the live feed carries
// both, so in practice every daily entry gets a card; the guard exists so a malformed entry
// (missing either) is skipped rather than rendering an empty card — same "absence beats filler"
// instinct as the plan's guardrail, applied at the floor.
export function infogramEligible(entry) {
  return Boolean(
    entry &&
      String(entry.headline ?? "").trim() &&
      String(entry.dek ?? "").trim()
  );
}

// Site-relative path the feed carries and the app resolves via AppConfig.imageURL (like `image`).
export function infogramRelPath(urlLane, date) {
  return `/desk/${urlLane}/${date}/infogram.png`;
}

// No status label on the card (search plan G5, 2026-10-11). infogramStatusLabel() printed
// "Verified" for every filed entry; the status row that used it was retired on 2026-07-18
// (founder ruling) and nothing has imported it since, so it went rather than be a second, stale
// derivation. If a card ever carries a firmness label again it takes chipLabel() from
// src/lib/entryGates.ts, through loadDayData({ extras: ["entryGates"] }), the one derivation the
// front page uses.

// One plain sentence, for the app's accessibilityLabel and the feed's `infogramAlt`.
// British, no em dash, no hype (house rule). Strips the headline's own terminal punctuation so
// the sentence reads cleanly with a single full stop.
export function infogramAlt(entry, laneLabel) {
  const headline = String(entry.headline ?? "").trim().replace(/[.!?]+$/, "");
  return `The ARCHV ${laneLabel} card: ${headline}.`;
}

// Abbreviated date for the footer ("13 Jun 2026"), matching the mocks' footer note style. It comes
// from page-shell.mjs alongside longDate so both are pinned to UTC in one place; the local copy that
// used to live here printed the previous day on any machine behind UTC.

// Shrink-to-fit headline sizing so a one-word name and a two-sentence headline both sit inside
// the card; satori's lineClamp is the last-resort backstop so text can never overflow.
function headlineSize(text) {
  const len = String(text).length;
  if (len <= 20) return 104;
  if (len <= 34) return 84;
  if (len <= 50) return 66;
  if (len <= 74) return 54;
  return 46;
}

// tiny satori element helper (same shape render-mocks.mjs and build-article-pages.mjs use).
function el(style, children) {
  return { type: "div", props: { style, children } };
}
function metaRow(label, value) {
  return el(
    { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 22 },
    [
      el(
        {
          color: "rgba(242,234,211,.55)",
          fontFamily: "Inter Tight",
          fontWeight: 600,
          fontSize: 25,
          letterSpacing: 1.5,
        },
        String(label).toUpperCase()
      ),
      el(
        { color: INFOGRAM_CREAM, fontFamily: "Inter Tight", fontWeight: 600, fontSize: 30 },
        String(value)
      ),
    ]
  );
}

// The satori JSX-object tree for one story card. Pure: given an entry + lane, returns the tree;
// the caller renders it to SVG→PNG. Reproduces the mock chrome (lockup + kicker header, gold
// rules, Fraunces hero headline, mono facts row, thearchv.ca footer).
export function infogramTree({ entry, laneLabel, portrait, portraitIsFallback = false, lockup }) {
  const eyebrow = `${entry.day} · ${longDate(entry.date)}`.toUpperCase();

  // The header carries the identity of 29 Nov 2026: the horizontal ON-DARK lockup (cream type,
  // yellow bar and THE), drawn from the committed master, never as live type (founder, 2 Dec 2026:
  // "i dont want to see the old logo anymore on the app"; the app's reader shows these cards). It
  // replaced the typed "THE ARCHV." wordmark. The caller (build-infograms.mjs) rasterises the
  // master through lockupOnDark() in card-brand.mjs and passes { src, width, height, baseline } in,
  // because this module stays free of the render stack. Rows are bottom-aligned and the lane label
  // is lifted by the lockup's baseline offset, so the label stands on the same line as ARCHV.
  // No lockup passed means no mark at all, never the old type.
  const LABEL_SIZE = 22;
  const labelDescent = Math.round(LABEL_SIZE * 0.135); // Inter Tight baseline above a lineHeight:1 box's bottom
  const lockupEl = lockup
    ? {
        type: "img",
        props: {
          src: lockup.src,
          width: lockup.width,
          height: lockup.height,
          style: { display: "flex", width: lockup.width, height: lockup.height },
        },
      }
    : el({ display: "flex" }, []);
  const header = el(
    { display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 8 },
    [
      lockupEl,
      el(
        {
          color: INFOGRAM_GOLD,
          fontFamily: "Inter Tight",
          fontWeight: 600,
          fontSize: LABEL_SIZE,
          lineHeight: 1,
          letterSpacing: 3.5,
          marginBottom: lockup ? Math.max(0, Math.round(lockup.baseline - labelDescent)) : 0,
        },
        String(laneLabel).toUpperCase()
      ),
    ]
  );

  // Eyebrow pinned top, facts pinned bottom, the headline+dek floating in the centre band
  // between equal spacers — the same hero-centred balance the mocks use for their big number,
  // so a card with no hero figure reads as deliberate composition rather than top-loaded text.
  // Mandatory portrait (founder call 2026-07-21). Every card carries a face: the entry's own
  // illustrated headshot when the desk attached one, otherwise our OWN monogram (the on-dark
  // bar-and-A of 29 Nov 2026, via crest-badge-ink@512.png). Never a photo,
  // never a club mark - the same imagery rule the iOS app follows. The caller prepares the data
  // URI (satori cannot read webp, and this module stays pure so build-feed can import it without
  // pulling in sharp).
  // The monogram fallback goes in bare: no gold ring, no circle crop. A mark inside a gold ring on
  // navy is the silhouette of the retired disc crest (design review, 2 Dec 2026), and the kit's
  // monogram has no enclosure. It is drawn at 200px, and the PNG's transparent padding (about 18%
  // left of the bar) is pulled back so the bar lines up with the 76px text margin.
  const PORTRAIT_SIZE = portraitIsFallback ? 200 : 240;
  const portraitEl = portrait
    ? {
        type: "img",
        props: {
          src: portrait,
          width: PORTRAIT_SIZE,
          height: PORTRAIT_SIZE,
          style: portraitIsFallback
            ? {
                width: PORTRAIT_SIZE,
                height: PORTRAIT_SIZE,
                objectFit: "contain",
                marginLeft: -36,
                marginBottom: 44,
              }
            : {
                width: PORTRAIT_SIZE,
                height: PORTRAIT_SIZE,
                borderRadius: 120,
                objectFit: "cover",
                border: `3px solid ${INFOGRAM_GOLD}`,
                marginBottom: 44,
              },
        },
      }
    : null;

  const body = el({ display: "flex", flexDirection: "column", flexGrow: 1 }, [
    el(
      {
        color: "rgba(242,234,211,.6)",
        fontFamily: "Inter Tight",
        fontWeight: 600,
        fontSize: 24,
        letterSpacing: 3,
      },
      eyebrow
    ),
    el({ display: "flex", flexGrow: 1 }, []),
    el({ display: "flex", flexDirection: "column" }, [
      ...(portraitEl ? [portraitEl] : []),
      el(
        {
          color: INFOGRAM_CREAM,
          fontFamily: "Fraunces",
          fontWeight: 600,
          fontSize: headlineSize(entry.headline),
          lineHeight: 1.05,
          letterSpacing: -1,
          lineClamp: 4,
        },
        String(entry.headline)
      ),
      el(
        {
          color: "rgba(242,234,211,.72)",
          fontFamily: "Inter Tight",
          fontWeight: 400,
          fontSize: 34,
          lineHeight: 1.32,
          marginTop: 28,
          lineClamp: 3,
        },
        String(entry.dek)
      ),
    ]),
    el({ display: "flex", flexGrow: 1 }, []),
    // Status row retired 2026-07-18 (founder ruling, EDITOR_STANDARDS "Labels
    // retired from reader-facing copy"): verification stays backend discipline;
    // the card no longer prints it.
  ]);

  const footer = [
    el({ display: "flex", height: 1, backgroundColor: "rgba(201,161,74,.28)", marginTop: 40, marginBottom: 28 }, []),
    el({ display: "flex", alignItems: "baseline", justifyContent: "space-between" }, [
      el(
        { color: "rgba(242,234,211,.55)", fontFamily: "Inter Tight", fontWeight: 400, fontSize: 22 },
        `Source: The ARCHV, ${shortDate(entry.date)}`
      ),
      el(
        {
          color: "rgba(242,234,211,.75)",
          fontFamily: "Inter Tight",
          fontWeight: 600,
          fontSize: 22,
          letterSpacing: 1,
        },
        "thearchv.ca"
      ),
    ]),
  ];

  return el(
    {
      width: INFOGRAM_W,
      height: INFOGRAM_H,
      display: "flex",
      flexDirection: "column",
      backgroundColor: INFOGRAM_NAVY_DEEP,
      backgroundImage: "radial-gradient(at 50% -10%, #133A52 0%, #071C2B 62%)",
      padding: "72px 76px 56px",
      fontFamily: "Inter Tight",
    },
    [header, el({ display: "flex", height: 2, backgroundColor: "rgba(201,161,74,.4)", marginBottom: 48 }, []), body, ...footer]
  );
}
