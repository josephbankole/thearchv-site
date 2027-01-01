# thearchv.ca site - working rules for any agent in this directory

## The traps that bite every new session

0. **Nothing outside this repo may be read at build time.** Actions checks out `thearchv-site`
   alone, so any path reaching up past the repo root resolves on a laptop and fails in CI. On
   2026-08-04 the head-kit registry shipped as `../match-covers/carousel/head-kits.json`, the local
   build passed, and the Pages deploy died on ENOENT after Vite had already succeeded. Data a build
   script needs lives in `scripts/data/`. To prove it, clone the repo alone into an empty directory
   and run `npm ci && npm run build` there; a green local build in the workspace proves nothing.
1. **The local data files are STALE by design.** The daily engine (the morning desk
   job) commits `src/data/transferDays.ts` and `src/data/worldCupDays.ts` (and now
   `leaguesDays.ts`) straight to GitHub main via the Contents API
   (`../scripts/archv-site-commit.mjs`, PAT at `../.archv-gh-token`, never print it).
   Your checkout on `preview` does not have those commits. NEVER trust local data
   files as current, never "fix" them locally, and never edit archive content through
   this repo's branches: content changes go to main via the API, code changes go
   through preview.
2. **Deploy is a script, not a push.** Work on branch `preview`, commit, then run
   `bash scripts/deploy-site.sh` from the repo root. It merges preview into main with
   the engine's data files winning (--ours), prints what the merge changes, and asks before it
   pushes; GitHub Pages builds main. It also lists every hand-run step in
   `scripts/deploy-preconditions.txt` (migrations and functions the privacy policy relies on)
   and will not push until you confirm them, or pass `--preconditions-done`. When copy states
   something a hand-deployed migration or function makes true, add a line there in the same commit. Without a terminal (an agent session) it will not push
   unless you pass `--yes`, so read the printed diff first, then re-run with `--yes`.
   Pages builds flake: if the change is not live in ~4 minutes, check the run
   (`pages build and deployment` via the API with the PAT; the PAT cannot re-run
   workflows), then retrigger with an empty commit on main. Always verify live with
   a cache-busted curl grepping for something only the new build contains.
   `https://thearchv.ca/build.txt` holds the commit SHA of the live build; the workflow's
   "Verify live" step waits for it to match the run's commit.
3. **A green build is not "it works". Look at the running site on a real device before you deploy.**
   On 2026-08-04 a branch shipped that the founder could not scroll, with the logo clipped. It had
   passed a clean-clone `npm ci && npm run build`, `check-csp-hash`, `verify-csp-pages` across 123
   pages, a 905-element computed-style census proving the palette unchanged, and browser checks at
   1280, 375 and 320px. Every one of those is structural. None of them is a person using the page.
   Roll back first and diagnose after: the rollback took one revert and one Pages build.
   **Do not trust the in-app Browser pane for anything viewport-dependent.** During that incident it
   reported `innerHeight: 0`. A zero-height viewport means IntersectionObserver can never fire and
   GSAP computes nothing, so every reading about reveals, scroll position and element visibility was
   worthless, and it looked exactly like a real bug. It had already returned blank screenshots on
   scrolled pages earlier the same day. Use a real browser, or ask the founder.

   **The lesson, stated for the site as it is now (phase 2A, 2026-08-09).** The three homepage day
   rails this incident happened inside are gone: the front page is server-rendered cards in a grid.
   The rule is not about day rails. **A horizontal scroller must never be able to own a vertical
   gesture, and the way it starts owning one is a downward transform on something inside it.**
   The poster rail (`.rail`) left the homepage on 2026-10-12 for a static grid of Manchester
   United poster tiles. The sport tab bar (`.sportnav`), on the homepage and every static page,
   still scrolls sideways, and it carries `overflow-y: hidden` and a comment saying why. Keep the
   guard on anything new that scrolls sideways, and do not put a translate-down resting state
   inside one. The account below is the original diagnosis; line numbers in it are from the
   pre-rebuild `src/style.css` and no longer resolve.

   **Root cause, found 2026-08-04 by a controlled diagnosis run (no deploy).** The break is one
   declaration: `transform: translateY(16px)` at `src/style.css:784`, the resting state of the
   Tier 0 `[data-inview]` reveal.

   `.rail` (`src/style.css:353`) is `overflow-x: auto`. When one axis is not `visible`, CSS sets the
   used value of the other axis to `auto`, so every rail has always been a vertical scroll container
   too. It simply never had anything to scroll. The day cards sit 8px clear of the rail's bottom
   padding edge; translating them down 16px pushes them 8px past it. Each day rail then reports a
   `scrollHeight` 8px greater than its `clientHeight`, and an element with vertical scroll room owns
   any vertical gesture that starts inside it. Touch scrolling latches to the nearest scrollable
   ancestor for the whole gesture and does not hand it back to the page. The three day rails are
   full bleed and 600 to 780px tall on a phone, so across most of the desk region of the homepage a
   swipe moves the rail 8px and the page not at all. That is the founder's report, exactly.

   Measured at 500x749 with `.is-mobile` set, walking from `document.elementFromPoint` up to the
   nearest vertically scrollable ancestor, 296 sample points per screen:

   | scrollY | branch 60fda38 | control 90545d4 |
   | --- | --- | --- |
   | 1200 | page 32, leagues rail 264 | page 296 |
   | 2000 | page 184, transfer rail 112 | page 296 |
   | 2800 | page 160, transfer rail 136 | page 296 |
   | 3600 | page 136, worldcup rail 160 | page 296 |

   Rail vertical overflow: 8px on all three day rails on the branch, 0px on all three on the
   control, and 0px on the archive poster rail (`#rail`, which carried no reveal and was removed on
   2026-10-12) in both.

   **Two one-line fixes, each verified on its own.** Applied separately to the running branch build,
   each returned page ownership to 296 of 296 sample points:

   - Make the reveal opacity-only: drop `transform: translateY(16px)` from `[data-inview]` and
     transition `opacity` alone. The reveal still reads.
   - Or add `overflow-y: hidden` to `.rail`. A horizontal scroller should never own a vertical
     gesture, and this holds even if something else pokes below the rail later.

   Ship both. The second is the guard rail. Note that `.rail` already clips its children's ink at
   the padding box in both axes, so the `box-shadow` the Tier 0 pass added to `.day` was mostly
   being clipped anyway; give the rail bottom padding if that shadow is meant to show.

   **The clipped logo is not this branch.** At 500px wide the hero crest's top sits at 112px and the
   fixed masthead's bottom at 132.5px, an overlap of 20.5px, identical on the branch and on the
   pre-branch control. `.hero` takes `padding-top: 7rem` under 640px while the fixed chrome is a
   2.75rem sport tab bar plus an 88.5px masthead. It is an older bug the founder happened to notice
   on the same pass. Fix it separately, and do not let it hold the re-land.

   **What re-lands untouched:** the author page, the `max-image-preview:large` robots directive, and
   the whole static half of the Tier 0 pass in `scripts/shared/page-shell.mjs`, including the
   `.more-card__headline` and `.lane-card__headline` `display: block` fix. The static page family
   ships no bundled JS (true then; since 2026-11-21 the sport pages load one self-hosted module
   for the sport icon, which moves nothing in the page), so it has no reveal and no transform. Measured on an article page from the
   same build: the page owns 296 of 296 sample points at every scroll position and `.sportnav` has
   no vertical overflow. Only the homepage half of Tier 0 needs the change above.

   **How to re-land it, because a plain merge will not (verified 2026-08-04, evening).** The
   rollback was `054ff1d`, a revert of the merge `4a38d95`. That merge is still an ancestor of main,
   so git treats preview's commits as already merged: running `scripts/deploy-site.sh` today reports
   a clean merge and changes exactly one file, `CLAUDE.md`, leaving zero occurrences of
   `[data-inview]` in main's `src/style.css`. On the day Tier 0 comes back with the scroll fix, that
   same merge will report clean, push, go green and ship none of it. Re-land off a branch cut fresh
   from main, or `git revert 054ff1d` first. Do not diagnose that as a deploy failure.

   **RE-LANDED 2026-08-04, evening**, by `git revert 054ff1d` on a branch cut fresh from main, with
   both fixes in and `.day-rail` bottom padding raised to `1.5rem` so the Tier 0 shadow is no longer
   clipped. `.sportnav` got the same `overflow-y: hidden` guard in both copies although it measured
   clean, because it is the identical latent hazard. Re-verified in real Chrome against the built
   dist and again against the deployed site: 296 of 296 sample points owned by the page at four
   scroll positions, at desktop and at 500px with `.is-mobile`, and 0px of vertical overflow on all
   four rails. The `[data-inview]` and `.rail` rules now carry comments saying why; a downward
   transform on a card inside a rail is the thing not to reintroduce.

   **Method note, because this is what made it provable.** Build the pre-change commit into a second
   worktree, serve both, and measure the same thing on each. One build tells you nothing about
   whether a number is a regression: the 8px read as noise until the control returned 0. Measure
   scroll ownership, not screenshots. `window.scrollTo` works perfectly in the broken state, because
   programmatic scrolling never consults the gesture target, so any check built on it reports a
   healthy page. And set `scroll-behavior: auto` before measuring, because `html` carries
   `scroll-behavior: smooth` and any reading taken mid-animation is worthless.

## What this site is

Vite + TypeScript + GSAP. Not a single-page site: it is a page graph of static families
(front page, lane fronts, article pages, sport sections, glossary, the About page, duels, the
daily game), and `npm run build` is a chain of generators, not one bundle.
British voice, no em dashes, restrained register. CSP is strict: no inline scripts on the
homepage beyond one hashed bootstrap, and every inline script in the static family is
allowed by an exact sha256 (see the CSP section under Per-article pages). Reduced motion is
a hard requirement on any animation; `src/anim/` shows the register (fast, no bounce,
content readable if JS never runs).

**THE BRAND IS A LIGHT TOKEN SYSTEM ON WARM PAPER, and any file still saying navy is out of date.**
Phase 2A (2026-08-09) flipped the ground and the ink across every page family in one pass. On
2026-10-13 the founder asked for "a slightly darker background colour for the website, and a
better contrast so the writing is more visible", so the white ground became warm off-white and
the three paler text tokens were darkened (the "white system" names in older notes mean this).

- `--bg` #F4F1EA, `--bg-sunken` #EAE6DC, `--ink` #1E223D, `--ink-soft` #3C4163,
  `--ink-muted` #4C5176, `--accent-fill` #F54F1B, `--accent-ink` #B23109, `--rule` #D9D3C5,
  `--rule-soft` #E7E2D6, `--confirmed` #176A2E. (Was #FFFFFF, #F4F2F3, ink unchanged, #4A4F73,
  #5F6485, #F54F1B, #C93A0F, #DED9DB, #EDEAEB, #1E7A38.) `--reported` is #6E5600 and `--bg-raised`
  (src/style.css only, a card or strip lifting off the paper) is #FAF8F3.
- Contrast, ground / sunken: ink 13.78 / 12.47, ink-soft 8.75 / 7.92, ink-muted 6.78 / 6.14,
  accent-ink 5.58 / 5.05, confirmed 5.93 / 5.37, reported 6.22 / 5.63, white on accent-ink 6.29.
- **Two tokens are never text.** `--accent-fill` measures 3.09:1 on the ground and `--ink-faint`
  (#7A7F9E) 3.48:1, so both are fills, bars and marks only. The text form of the accent is
  `--accent-ink`, and the readable muted text token is `--ink-muted`. Reaching for the bright
  orange because a label looked quiet is the mistake that keeps getting made.
- The crest's white disc and the navy crest, poster and infogram surfaces are deliberately
  untouched: the disc now reads as a white round badge on the paper.
- **The old navy names still resolve.** `--navy: var(--bg)`, `--cream: var(--ink)`,
  `--gold: var(--accent-ink)` and the rest are aliases, deliberately, so no rule written
  against the old vocabulary had to be rewritten. They are a migration seam, not a palette.
  New rules should use the real names.
- Type: **Anton** for display (self-hosted latin subset at `public/fonts/anton-latin.woff2`,
  preloaded on the front page), Fraunces and Inter Tight for everything else.
  **No page loads Google Fonts (2026-10-12).** The front page bundles the two families through
  `@fontsource-variable`; every static page self-hosts the same wght woff2 files from
  `public/fonts/` (latin + latin-ext, `unicode-range`). The page shell writes them through
  `fontLinks()` (`FONT_FACE_CSS`, Inter Tight preloaded), `public/content.css` carries Inter Tight,
  and the five hand-built pages under `public/` that need them (`/app`, `/start`, `/quiz`,
  `/dispatch`, `/support`) carry a pasted copy. CSPs name no font host;
  `cspMeta()` no longer takes `googleFonts`. Change the faces in one place, change all three.
- **The token block is duplicated in four files that do not import each other**:
  `src/style.css`, `pageStyles()` in `scripts/shared/page-shell.mjs`, `public/content.css`,
  and `scripts/shared/card-brand.mjs` for the rendered share images. Change one, change all
  four. `scripts/check-tokens.mjs` is the build step that catches you: it parses the nine core
  tokens out of all four declarations (plus the three hand-built `public/` pages through their
  legacy navy aliases) and fails the build on any disagreement. It runs at the front of the
  chain beside `check-csp-hash.mjs`. Two known exclusions are printed on every run rather than
  buried: `--cream-dim` genuinely disagrees between the shared files and the hand-built pages,
  and `--accent` / `--accent-fill` is a spelling split bridged by a table.
- Adding a sixth hue is a brand break, not a refactor. Two hand-built pages under `public/`
  declare their own small `:root` (`/app`, `/start`, `/quiz`); they carry the same values.

**The front page is rendered at build time, and the bundle enhances it.**
`src/render/home.ts` builds the lead, the Dispatch block (three newest long reads) and the Desk Brief into the
HTML. **The front page was cut back on 2026-10-13 (founder) to five things: the live scores
strip, the lead (the day's story), the Dispatch block, the Desk Brief and four poster tiles.** (The four poster tiles became four seasonal shop tiles on 2026-11-25, see "The front-page shop section" below. The Wire block joined on 2026-10-28 and the Video block, directly under the scores strip, on 2026-11-21; see the trim section below.) The Dispatch block (the three newest long reads) replaced "Today at the desk" the same day (founder: it repeated the football leagues). Each scores-strip match links to `/scores/?match=<id>`, which opens that match's details.
The three desk bands, the app block, the legends wall, the long-reads accordion, the FAQ and the
partnership form are off it; see "The front page after the 2026-10-13 trim" below for where each
went.
`vite.config.ts` swaps them in through the `archvHome()` plugin, which runs in `npm run dev`
as well as in `npm run build`, so a developer sees what ships.

- Each block is an HTML comment marker in `index.html` (`<!--archv:lead-->` and friends) and
  the plugin **throws** if one is missing. A silently unfilled block is the failure this whole
  arrangement exists to remove.
- **Nothing in `src/render/` may emit a `<script>` tag.** `index.html` carries exactly one
  inline bootstrap and `scripts/check-csp-hash.mjs` asserts that count.
- `src/main.ts` creates no front-page content. It attaches behaviour: the masthead menu, the
  sport tabs, the scores strip, the moved-anchor redirect, analytics. If the bundle never arrives the page still reads, and that is the test to apply
  to anything new.
- (The long reads accordion, a native `<details>` per essay, left the front page on 2026-10-13;
  the same rule holds if it ever returns: do not reintroduce a button plus a panel with a CSS
  resting height of zero.)
- There is no WebGL hero and no `three` anywhere: `three` and `@types/three` left
  `package.json` in phase 3 (2026-08-09). A stale `node_modules/three` on a laptop is a leftover,
  not a dependency. The only WebGL on the site is the sport icons, which are hand-written and
  import nothing (see "The sport icons" below).

**Illustrated art goes through the registry, never a hand-written path.**
`scripts/data/illustrated.json` is the one list of drawn portraits and ARCHV club badges.
Read it through `scripts/shared/illustrated.mjs` (generators) or `src/render/illustrated.ts`
(front page); the two mirror each other and share the JSON, so change a matcher and change
both. `entryArt(entry)` is the resolution chain every card and article uses: the desk's own
filed image, then a banked portrait of a player named in the headline or standfirst, then the
club badge, then **nothing**. A miss renders no `<img>` at all. Never add a face to that
registry on one source: each head-bank entry is identified by both the bank index at
`../player-headshot-bank.md` and the desk's own committed `imageAlt` for that same file, and
the 2026-08-05 Alex Scott case is why. Bare mononyms are left out on purpose.

**Photographs are a second kind of row in that registry (founder ruling, 21 Nov 2026).** His words:
"lets use free-licence one from Wikimedia Commons with credit, if an up to date photo does not
exist, then we will create an illustration", and never a photo on the shop side. A row with
`kind: "photo"` keeps its illustration (`src`, `alt`, `hd`) and adds `credit`, `licence {name, url,
author, source, checked}` and `photo {src, width, height, square, alt, taken, original, crop, ...}`.
Every other row is `kind: "illustration"` and renders exactly as before. See "Photographs" below.

**Small portraits come from `public/thumbs/` (2026-10-12).** The 64px card circles used to pull the
600px `heads/hd` rebuilds and the 1024px Legends art. `scripts/build-thumbs.mjs` (in the build
before `vite build`, or `npm run thumbs`) writes a 128px and a 320px WebP of every file on those
two shelves to `public/thumbs/<width>/<original path>`, keyed by content hash in
`scripts/data/thumbs.json`, and `cardArt()` and the /legends/ list emit srcset from them through
`scripts/shared/thumbs.mjs`. A head with no thumbs falls back to its original src, so nothing
breaks; run the script and commit `public/thumbs/` plus the manifest after adding or replacing a
head. The originals stay for the app feed, share cards and article art.

## Photographs: free-licence Wikimedia Commons, with credit (founder ruling, 21 Nov 2026)

- **Source.** Wikimedia Commons files only, each checked for identity, licence (never NC or ND) and
  date (2024 or later for anyone active; a legend may be older) in
  `../photo-sourcing-2026-11-21/manifest-verified.json`. No agency, club or press photos.
- **Pipeline (not in the build).** Originals are downloaded one at a time to
  `../photo-sourcing-2026-11-21/originals/` and kept byte for byte, author and licence metadata
  intact. Never run a metadata or watermark strip on these third-party files. A face box comes from
  macOS Vision; `scripts/photos/make-photos.mjs` crops (the only alteration besides resizing) to
  `public/photos/<slug>.webp` (4:5, 960x1200 at most) and `public/photos/sq/<slug>.webp` (square,
  640 at most), records the crop boxes, and writes the row. `npm run thumbs` makes the 128/320px
  thumbs (`photos/sq` is a thumb shelf). Commit `public/photos/`, `public/thumbs/`, `thumbs.json`
  and `illustrated.json` together. Look at a contact sheet of the crops against the manifest's
  reference thumbs before committing: the face box picks the largest face.
- **Resolution.** `entryArt()` (both readers, MIRRORED, parity-checked): a player named in the copy,
  or a filed entry image that is that row's own file or shares its hd stem (`playerForImage()`),
  resolves to `kind: "photo"` with `src` (4:5), `square`, `alt` ("<Name>, photographed <year>"),
  `credit`, `licence` and `share` (the illustration, or the desk's filed image). Card circles and
  the 96px article circle draw `square`.
- **Credit: only what the licence requires (founder, 26 Nov 2026: "only add credits that are
  legally required, if we dont need to add wiki commons details then remove it").** Read against
  the CC 2.0, 3.0 and 4.0 legal codes and checked by three independent reviewers that day.
  CC0 photos carry NO credit anywhere (no `credit` field, not on the About list, `photoCredit: ""`
  in the app feed). CC BY and CC BY-SA photos carry "Photo: <attribution>, <licence>, cropped"
  (`creditText()` in `scripts/shared/photo-credit.mjs`): the attribution is the credit the author
  asked for on Commons (e.g. "Bryan Berlin / WikiPortraits"), linked to the file page; any
  copyright notice the file carries follows it ("©SPORTSFILE"); CC 2.0/3.0 files put the title in
  front; the licence links to its deed. "Wikimedia Commons" is not required and is not printed.
  The per-photo fields live in `scripts/data/photo-attribution.json` (read from each Commons page
  and the original's EXIF on 26 Nov). The caption shows under a photo at reading size (article
  circle, front-page lead) and is omitted when empty; `/about/#photo-credits` lists only the
  photos that need a credit, and is the credit for the uncaptioned 64px card circles, linked from
  every footer. Only CC0, CC BY and CC BY-SA files are allowed: a bare "Public domain" tag can be
  US-only (Jannik Sinner's White House photo was taken off for this, and its embedded notice
  limits it to personal use). `check-portrait-provenance.mjs` enforces all of it.
- **Notices stay with every copy.** The CC 2.0/3.0 licences ask that existing copyright and
  licence notices stay intact. sharp drops metadata on re-encode, so `make-photos.mjs` writes the
  original's Artist and Copyright (plus the licence and the file page) back as EXIF on both crops,
  and `build-thumbs.mjs` keeps EXIF on the `photos/sq` thumbs. **Never run the remove-ai-marks strip
  (`clean_file.py`, `exiftool -all=`) on `public/photos/` or its thumbs.**
- **The wall.** A file that leaves the site never carries a photo: og and twitter cards, JSON-LD,
  RSS, sitemaps, posters, the shop, storefront and posters feeds, the sport icons, and the app's
  `image` field (it goes on the app's share poster). Share cards use `shareArt(art)`, and
  `artPng()` in `card-brand.mjs` throws on a photo path. `scripts/check-photo-wall.mjs` (end of the
  build) fails on any of those in `dist/`; `check-portrait-provenance.mjs` fails a photo row that
  is not a Commons file with licence name, deed, author, source and date checked, carries NC or ND,
  has a non-house credit, an "illustrated" alt, or a missing file.
- **App feed (additive, optional strings).** An entry whose `image` is a photographed player's hd
  head also carries `photo`, `photoSquare`, `photoAlt`, `photoCredit`, `photoLicence`,
  `photoLicenceUrl`, `photoSource`. `image` is unchanged and stays the illustration. Any app that
  shows `photo` must show `photoCredit` with it, and never put it on the share poster.
  `app-contract.test.mjs` checks the fields come as a set and stay on the shelf.
- **Where there is no photo, the illustration stays.** Do not commission a new illustration for a
  person who has a photo row, and do not remove an illustration a photo row still points at.
- **Photo-only rows (founder, 25 Nov 2026: "Yes, add them").** A verified Commons photo of someone
  we never drew is a row with `kind: "photo"`, `photoOnly: true` and NO `src`, `alt`, `width`,
  `height` or `hd`. It shows on the site like any photo row; `entryArt()` gives it `share: null`, so
  share cards fall back to the house card, JSON-LD carries no image for it, and the app (which reads
  only rows with `hd`) shows the crest or the next banked face. That means on a story that names a
  photo-only person first, the site and the app can show different people; accepted, because the
  app may never carry the photo. Bare mononyms are never registered (Pele stays out).
  `make-photos.mjs --create` writes these rows; `check-portrait-provenance.mjs`,
  `check-app-heads.mjs` and `check-illustrated-parity.mjs` hold the shape and the null share. The
  runner for the remaining downloads is `../photo-sourcing-2026-11-21/finish-photos.sh`.

## The front page after the 2026-10-13 trim

Founder, 2026-10-13: "live scores across the top of the page, plus a visible link to go to the
scores page ... less stuff on the first page, just the brief, the story of the day, and a few
posters at the bottom of the page, the rest can live in sub pages."

- **Live scores strip.** `<section class="scores-strip">` at the top of `<main>`, under the sport
  tabs. The "All scores" link to `/scores/` is server-rendered and pinned OUTSIDE the scrolling
  track, so it is visible with the feed empty or down. `src/components/scoresStrip.ts` (bundled,
  not inline, so the one hashed bootstrap script is still the only inline script and
  `check-csp-hash.mjs` still holds) fills the track from the public `archv-scores/1` feed
  (`https://fpsfnhjxczzyqurzbqpt.supabase.co/storage/v1/object/public/live/scores.json`). The
  homepage CSP names that Supabase host in `connect-src` and nowhere else; `form-action` is
  `'self'` since the Web3Forms form left. Live matches first, then today's results and fixtures in
  the reader's local time, else the next day's fixtures. It polls every 30 seconds only while a
  match is live (or due within two minutes before / fifteen after kickoff) and the tab is visible.
  Its status wording mirrors `scripts/shared/scores-client.js` (the inline client on /scores/):
  change one, change the other. The track carries `overflow-y: hidden` (trap 3). It prints no
  competition label, so it carries no competition logo; since 25 Nov 2026 a 16px club crest sits in
  front of a team's name when the crest registry has one (see "Club crests" below).
- **Where each removed section went.** Football Leagues, Transfer Desk and International Football
  bands: `/desk/leagues/`, `/desk/transfer/`, `/desk/world-cup/` (lane indexes; all three are in
  the masthead menu). The Legends: `/legends/`. Long reads: `/reads/`. Quick answers (FAQ): the six
  answers are the glossary entries' own opening definitions, so the glossary, which since
  2026-10-20 sits inside Football, explained (menu label "Football, explained", `/explainers/`;
  `#faq` lands on `/explainers/#glossary`); the FAQPage JSON-LD came off the front page with the
  visible block. "The archive, in
  your pocket" block: the menu's gold "Download the app" slot, the footer button and `/app/`. "The
  fans are already here" CTA: `/about/#contact` (menu "Partner with us" and the footer button);
  the Web3Forms form and `contactForm.ts` are gone, so partnership enquiries are the mailto on
  /about/ now. "Read the finals" and "The ARCHV explains" lists: `/finals/` and `/explainers/`,
  linked from the front-page footer. The poster grids: `/posters/`
  (`scripts/build-posters-page.mjs`, tiles from `scripts/data/poster-tiles.json`, indexable, in
  the sitemap); since 2026-11-25 it holds only posters still on sale (the four skyline final posters on shop.thearchv.ca; the five Manchester United Women Etsy listings were found unavailable that day and removed), and the front page no longer reads it.
- **Old anchors still resolve.** The iOS app's fallback share links point at `thearchv.ca/#transfer-desk`,
  `#world-cup` and `#football-leagues` (`thearchv-app/TheARCHV/Models.swift`, `siteURL`). Those ids
  are gone from the page, so `src/ui/movedAnchors.ts` (run first in `boot()`) `location.replace`s
  them, and `#legends`, `#long-reads`, `#faq`, `#partnerships`, to the page that holds the section.
  Do not repoint the app; keep this map in step with the menu.
  The two meta-refresh stubs `public/desk/index.html` and `public/world-cup/index.html`, which used to
  refresh to `/#transfer-desk` and `/#world-cup`, now refresh (and canonical) straight to the lane pages.
  Four more stubs are GENERATED, not hand-built, by `scripts/build-about-page.mjs` (2026-10-19):
  `/standards/`, `/corrections/`, `/privacy/` and `/authors/joseph-bankole/`, each pointing into
  `/about/`. See "The About page" below.
- **The masthead menu** now lists thirteen internal destinations (front page, live scores, the
  three desks, Legends, Long reads, Football, explained, Posters, Player duels, Daily archive game,
  Partner with us, RSS). Three copies, no shared import: `index.html`, `masthead()` in
  `scripts/shared/page-shell.mjs` and the hand-built nav in `scripts/build-content.mjs`. The panel
  scrolls inside itself (`max-height` + `overflow-y: auto`) on a short phone. "Quick answers"
  (`/glossary/`) became "Football, explained" (`/explainers/`) on 2026-10-20.
- **The footer has one links row (2026-10-20, founder: "fewer sections").** The trust row and
  `trustLinks()` are gone; every footer carries one About link (`/about/`) and one YouTube link
  (`https://www.youtube.com/@thearchvca`, new tab), and the Glossary and podcast links are out.
  Four copies: `index.html` (the More row, plus its CTA row with Partner with us), `footer()` in
  page-shell (Football, explained in Glossary's old place), and the hand-built rows in
  `build-content.mjs` and `build-day-pages.mjs`. Change one, change them all, and check the built
  dist, not the source.
- **The glossary lives under Football, explained (2026-10-20).** Every `/glossary/` URL stayed (hub,
  entries, canonicals, cards, DefinedTermSet url, sitemap rows): the entries are the site's top
  search earners and Pages cannot 301. `/explainers/` carries a `#glossary` section listing every
  term (`build-section-pages.mjs`, explainers front only, so the other fronts are byte-identical),
  its CollectionPage `hasPart` names the DefinedTermSet, and the glossary breadcrumbs run The ARCHV
  / Football, explained / Glossary in both the visible crumbs and the BreadcrumbList. The
  explainers crumb label is "Football, explained" in `build-content.mjs`, `build-section-pages.mjs`
  and `build-search.mjs`; the hub's eyebrow is "The ARCHV explains" so it does not repeat the h1.
- The Desk Brief is a full-width block (was a side rail beside the bands) and the scroll-spy nav
  (`.spynav`) is gone, since the page has one section left.
- **The sport header is breadcrumb, h1, then the strips (2026-11-21).** The sport hubs
  (`build-sport-pages.mjs`) and the `/<sport>/questions/` lane fronts (`renderSportLane` in
  `build-lane-pages.mjs`) no longer print an eyebrow (it repeated the h1) or a desk lede (the
  dated "latest answer is from 22 September" line told every visitor the desk was stale).
  `sportDeskLede()` and the per-sport `lede` strings are deleted; do not bring them back.
  `SPORT_DESK_COPY[key].about` is the evergreen meta, og, twitter and JSON-LD description for
  both page kinds and the search index line, and `desk-cadence.test.mjs` fails it if a cadence
  word or a date gets in. The h1 sits in `<div class="sport-head__title">`, a flex row that
  exists so a sport icon (about 96px) can mount beside the h1 without restructuring. The Wire
  subline, edition and attribution lines and the tables attribution are not subheaders and stay.

- **The video block sits directly under the scores strip, above the lead (founder, 2026-11-21).**
  So the front page is now seven blocks: scores strip, Video, lead, The Wire, the Dispatch block,
  the Desk Brief, four seasonal shop tiles (four posters until 2026-11-25). Marker `<!--archv:videos-->`, rendered by `renderHomeVideos()` in
  `scripts/videos/lib.mjs` (the whole `<section>` or nothing): "Watch", three long-form videos,
  and "Shorts", six. Each card is a plain link to YouTube with our own copy of the thumbnail, the
  title and the date; no view counts shown, ever (they lag, and YouTube's policy wants a shown
  count current).
  - **Every public upload shows, with no review (founder, 2026-11-21: "show every upload
    automatically, if we can show the most popular this week that would be ideal").** This
    replaced the approve-first gate of commit `664bdb0` the same day: `videos-approved.json` and
    its filter are gone, and a test fails if they come back.
  - **The order is `rankVideos(items, now)` in `scripts/videos/lib.mjs`, a pure function run once,
    at fetch time.** For each group: the entries published in the seven days before the fetch,
    most viewed first (ties to the newer), then the older entries, newest first. So the cards
    shown are the week's most viewed, and when the week holds fewer than the slots (3 and 6) the
    next newest older videos fill them. The feeds give `media:statistics views` for the newest 15
    of each kind; a missing count is 0. `views` is stored in `scripts/data/videos.json` **as a
    sort key only**: `loadVideos()` strips it, so it reaches neither the page nor
    `dist/feed/videos.json`. The rubrics stay "Watch" and "Shorts". **Never label the block or a
    card "most popular", "trending" or the like:** a filled slot is not the week's most viewed, so
    the claim would be false for some cards (a test holds this). A list kept from the live site
    (the CI fallback) has no views and keeps the order it was published in.
  - **Data.** `scripts/fetch-videos.mjs` (`npm run videos:fetch`) is the only step that reads
    YouTube: two public Atom feeds, no API key (long-form playlist `UULF...`, Shorts `UUSH...`, each
    entry cross-checked against its own `/watch` or `/shorts/` link). It writes the committed
    snapshot `scripts/data/videos.json` (`archv-videos/1`) and one WebP per video in
    `public/media/videos/`. The build reads only the snapshot (trap 0). On a network error or a
    result that looks wrong (an empty list, under half the snapshot's count) it does not refresh
    and exits 0 with a loud line and, in CI, a `::warning::` on the run summary; `--strict` exits 1.
    **CI commits nothing, so the committed snapshot is frozen at its last hand commit.** In CI
    the fallback is therefore the list the live site is serving (`thearchv.ca/feed/videos.json`
    and its thumbnails) when that is valid and newer, and only then the committed snapshot.
    `loadVideos()` returns null once the snapshot is over `MAX_AGE_DAYS` (30) old, so a month of
    failed fetches drops the block and empties the feed; it never serves older data. The feed
    parser reads link attributes in any order and either quote style. **Not in `DATA_FILES`**: no desk commits it to
    main, and its lists legitimately shrink (a deleted video, a newly hidden one), which the shrink
    guard would read as damage.
  - **`scripts/data/videos-hidden.json` keeps a video off the site, and is empty.** Until
    2026-11-21 it listed eight uploads whose thumbnails are match frames or replica shirts (the
    rights line: no crests, kits, sponsor marks or match photographs anywhere). The founder's
    ruling that day lets every upload show, so the list was emptied and those thumbnails are now
    mirrored like any other; the YouTube thumbnail mirror is the one place the rights line gives
    way, by his word. The file and the mechanism stay so he can hide one by id: add
    `{ "id", "why" }` and it is never mirrored, rendered or published in the feed. Hiding is one commit to
    that file and must deploy on a day YouTube does not answer: `loadVideos()` drops the card,
    `build-feed.mjs` sweeps any thumbnail not in the list out of `dist/media/videos/`, and the
    fetcher takes hidden entries out of a kept snapshot. No test may fail because a hidden id is
    still in the committed snapshot or still has a file in `public/`.
  - **Playback.** `src/components/videos.ts` (bundled, attached in `boot()` through `safe()`) turns
    a plain click into YouTube's own iframe from `https://www.youtube-nocookie.com/embed/<id>`,
    in a sibling element of the link, never inside it. One player at a time; a modified click still
    opens YouTube; no YouTube JS API; the iframe keeps the page's referrer policy (YouTube needs
    the Referer, never add `no-referrer`). The player is never under 200 by 200 and nothing is
    drawn over it (`scroll-margin-top` on the player keeps it clear of the sticky tab bar).
    A playing long-form card opens in place across the Watch column at desktop and on a phone;
    on a tablet (720 to 1023px) it takes the full row and `videos.ts` moves the `<li>` to the
    head of the list and back, never CSS `order`, so the tab order matches the screen. A
    playing Short widens to 300px.
  - **Layout.** At 1024px and up Watch (three rows, still left, words right) and Shorts sit side
    by side in one band, so the lead headline shows in the first screen at 1440 by 900. Below
    that the two groups stack and the lead starts below the fold. **Under 720px the block is
    compact (founder, 2026-11-21):** one long-form video as a row (still left, words right; the
    second and third are `display: none` at that width) and the Shorts strip with 132px cards
    and titles clamped at four lines, so the lead headline starts about one screen down at 390
    by 844 (lead h1 top measured in headless Chrome: 1452px before, with three long-form
    cards, 901px after). Tablet and desktop are unchanged. The play mark sits where the
    channel's thumbnails have no words: bottom-right on a long-form still, top-right on a Short.
    Long-form titles print whole; a Short's title clamps at five lines.
  - **CSP.** The homepage literal says `frame-src https://www.youtube-nocookie.com` (it was
    `'none'`). `img-src` is unchanged because the thumbnails are ours. `verify-csp-pages.mjs` now
    fails any page that carries `data-embed-origin` or a static `<iframe src>` its own `frame-src`
    does not name. `EMBED_ORIGIN` lives in `scripts/videos/lib.mjs` and again in `videos.ts`; a
    test holds them together.
  - **Trap 3.** The Shorts row scrolls sideways at every width, so it
    carries `overflow-y: hidden`. Nothing in the block is transformed or translated; keep it so.
  - **Deploy cadence: no scheduled run (founder, 2026-11-21: no daily rebuild).** `deploy.yml`
    runs the fetcher before `npm run build` (tolerant, `continue-on-error`) on every push to main
    and on a manual run, so each desk push refreshes the list. The daily `schedule` trigger that
    shipped with the block was removed the same day. On a day with no push the list stays as the
    last deploy left it; `MAX_AGE_DAYS` (30) is the backstop, and YouTube's policy asks for stored
    data to be refreshed within 30 days. CI commits nothing. The committed snapshot is the
    fallback and what a local build shows.
  - **Privacy.** `/about/#privacy` says thumbnails are served by us and nothing reaches YouTube
    until play. Hot-linking a thumbnail, or loading the player before a click, makes that false.
  - Tests: `scripts/test/videos.test.mjs` (recorded feeds in `scripts/test/fixtures/videos/`, no
    network) and the video cases in `home-feeds.test.mjs`, all inside `npm run test:home`.

## The sport icons (2026-11-21)

One interactive 3D object per sport: a football, an American football, a single-seater racing
car, a tennis ball, a golf ball, a basketball, a baseball, a pair of boxing gloves (combat) and an
ice hockey puck and stick (hockey). Nine in all since 10 Dec 2026. Slow idle turn, drag to spin, toon-shaded in the
site's own tokens so it reads as house illustration.

- **Where.** Each sport's page carries its own object and no other (founder, 10 Dec 2026, "own
  icon only"): beside the h1 on every sport hub and its `/<sport>/questions/` front
  (`sportIcon(key)` in `scripts/shared/page-shell.mjs`, 96px, 72px on a phone), and beside the
  "Football" h1 on /football/ (hand copy in `football/index.html`, `.footballhead__titlerow`, loaded
  by a dynamic import in `src/main.ts`; it moved there from the head of the scores strip). **The
  homepage carries no 3D icon at all**: its row of sport tiles was removed on 10 Dec 2026, and the
  tab row is the way into each section. `sport-icon.test.mjs` holds both: one icon on /football/,
  none on `/`, and (run after a build) exactly the page's own icon beside the h1 on every hub and
  questions front. The sport tab bar carries a static 16px inline SVG glyph per sport
  (`sportGlyph()` in `scripts/icons/markup.mjs`; hand copies in `index.html` and
  `football/index.html`). **Never a canvas in the tab bar**, and the module refuses to start inside `.sportnav` or anything that scrolls
  sideways. On phones (640px and under) both families show the glyph on the current tab only:
  six made the row 134px wider and pushed the current tab off-screen on `/golf/` and
  `/basketball/`, and the front page mirrors the rule so the bar does not change on the first tap.
  With nine sports the row is wider than a phone whatever we do, so since 10 Dec 2026 the
  masthead's inline script scrolls the current tab to the middle (`scrollLeft` on the row only,
  never `scrollIntoView`, trap 3), as `src/ui/sportTabs.ts` already did on the Vite pages. Between
  641 and 1199px the landing row's tabs close up (`padding-inline: 0.55rem`) and the static row's
  gap drops to 1rem below 1024px, so both fit whole from about 1000px and 900px.
- **The geometry is arithmetic, not a modelling file.** `scripts/icons/meshes.mjs` builds each
  mesh in Node; `scripts/build-sport-icons.mjs` (`npm run sport-icons`) writes
  `public/sport-icons/<key>.glb` and `<key>.svg`, and **both are committed**. The build runs
  `--check` only, which regenerates in memory and fails if a committed file is missing, over the
  cap (64 KB a mesh) or no longer what the generator makes. Change a mesh or a token colour, run
  `npm run sport-icons`, commit `public/sport-icons/`.
- **The GLB is plain on purpose.** One mesh, float32 POSITION and NORMAL, COLOR_0 holding real
  token colours, a `_PALETTE` slot per vertex, uint16 indices, no textures, no extensions. The
  CSP has no `'wasm-unsafe-eval'`, so Draco or meshopt would fail without a sound, and the iOS
  app will convert these same files to USDZ. Pose, light, toon bands and the palette ride in the
  mesh's `extras`, so the runtime and the poster read the same numbers.
- **The poster is the mesh, not a second drawing.** `scripts/icons/poster.mjs` projects the same
  triangles at the rest pose through the same camera and writes flat paths. It is what shows
  with no JS, with no WebGL2, and after a lost context, and the canvas fades in over it at the
  same pose. Poster and canvas cannot drift because there is one source.
- **`public/sport-icons/icon.js` is the one self-hosted module the static family ships.** Plain
  file, no import, no build, under `script-src 'self'`, so no CSP hash and no `cspMeta()` change
  (the same arrangement as `/search/search.js`). No three.js: it would cost about 120 KB gzipped
  for a toon ramp and an outline.
- **Scroll safety is the rule that file is written round (trap 3).** `touch-action: pan-y pinch-zoom` on the
  canvas (a pinch that starts on the icon still zooms the page), no `preventDefault`, no wheel or touch listener, pointer capture only after a touch has
  moved further sideways than up or down, opacity-only change from poster to canvas, nothing
  transformed at rest. `scripts/test/sport-icon.test.mjs` fails the build if any of that goes.
  Measured in headless Chrome with real touch events at 390px, 2026-11-21: a vertical swipe that
  starts on the icon scrolls the page, a horizontal one turns the object and the page does not
  move, the page owns 296 of 296 sample points on `/nfl/` and `/` (same as the control build),
  and the tab bar and scores strip keep their heights. **That is a simulator. Trap 3 still
  applies: try it with a thumb on a real phone before a deploy.**
- **Reduced motion** (the media query or the bootstrap's `.reduced-motion` class) is one still
  frame at the rest pose: no idle turn, no hover lean, no coasting. Dragging still works.
- **Colour.** Token names only (`RAMPS` in `scripts/icons/lib.mjs`); the runtime reads the live
  custom properties and the baked hex is a fallback the test keeps equal to the tokens.
  **One exception, founder-approved on 21 Nov 2026: the tennis ball is optic yellow felt with a
  paper seam.** The yellow (`#D3E03C` lit, `#BCCB2A` mid, `#98A61E` shadow) is `ICON_ONLY` in
  `scripts/icons/markup.mjs` and is used on this icon only: the mesh, its poster, and the fill
  of the tennis tab glyph (outline and seams stay `currentColor`). It is NOT a site token. Do
  not add it to any shared CSS token block (`check-tokens.mjs` guards those) or use it anywhere
  else; the runtime finds no custom property for it and uses the hex baked into the GLB, and
  `sport-icon.test.mjs` fails if the hex or a `--icon-tennis-felt` property turns up in
  `style.css`, `page-shell.mjs` or `icon.js`, or if another icon takes the ramp. American
  football leather stays `--accent-ink` rust (brown would be another hue; the founder kept it
  the same day).
- **Rights.** Generic objects only: no crest, maker's mark, number, sponsor or livery, and the
  car is nobody's chassis. **Its body is orange (founder, 2026-11-21: "orange body that reads
  better small").** The paper body it replaced was weak at 72px and below. The tub and sidepods
  take the `orange` ramp (`--accent-fill` and `--accent-ink`, the site's own accent and no
  team's colour); wing planes and the helmet are paper, endplates, pylon and halo ink, tyres
  line. One plain colour on the body: no number, stripe, logo or second body colour, and never a
  real team's scheme. That is still the line between a coloured toy and a livery.

## The margin art, "Field lines" (2026-11-21)

Founder's pick on 21 Nov 2026 from the side-margin demo (`../site-concepts-2026-11-21/`): a
hairline drawing of the page's playing surface, split down the middle across the two side
margins, that inks itself in as the page scrolls and is whole before the footer.

- **Where the drawing comes from.** `scripts/shared/margin-art.mjs`, `marginArt(sportKey)`: one
  module, no imports, two callers. `masthead()` writes it on every page-shell page with the sport
  key the generator already passes (no sport and football both get the pitch), and the
  `archv-home-ssr` plugin fills `<!--archv:margin-art-->` in `index.html`. Nine drawings: pitch,
  gridiron, circuit, tennis court, golf hole, basketball court, baseball diamond, boxing ring
  (combat, a square ring from above: never an octagon cage, which reads as one promotion's mark)
  and ice rink (hockey, a generic 200 by 85 ft rink with no centre-ice logo). **The F1 circuit is
  invented and must stay no real track's outline.** Paths only: no text, image, crest or mark.
- **No JavaScript.** One registered property, `--margin-ink`, runs 0 to 1 on
  `animation-timeline: scroll(root)` inside `@supports`; each path carries `--a` and `--w` (worked
  out at build time from where it sits) and turns that into `stroke-dashoffset`. No CSP change,
  and nothing here may ever emit a `<script>`. The property rests at 1, so a browser without
  scroll timelines, `prefers-reduced-motion`, the front page's `.reduced-motion` class and a
  page too short to scroll all show the finished drawing, still.
- **Thresholds: shown only when the empty margin is about 140px.** Front page: both halves from
  **1560px**, in the space outside the 1280px `.wrap`; below that the front page shows neither half (one
  half alone looked lopsided, changed 21 Nov 2026). The right gutter is not empty: the scores strip and the Shorts row
  bleed through it, which is why the right layer never uses it. Static family from **63.5em
  (1016px)** beside the 46rem column and from **77.5em (1240px)** on a `.wrap--wide` page (60rem),
  told apart with `:has(.wrap--wide)`; the wide value is the default, so no `:has()` means the
  safe one. Below that the layers are `display: none`. Phones never show it and fetch nothing
  (inline SVG, about 1 KB gzipped).
- **Fail closed.** The markup carries `hidden` and only these rules show it. The content.css
  family and `/scores/` call `masthead()` without `pageStyles()` and so show nothing. A new page
  whose main content is wider than 60rem must not load these rules as they stand.
- **Trap 3.** Fixed, `pointer-events: none`, `aria-hidden`, `contain` rather than `overflow` (so
  never a scroll container), nothing transformed, class name `.margin-art` (never `.rail`).
  `z-index: 0` puts it under `main`, the footer, the masthead and the sticky tab bar; it sits
  outside `<header class="masthead">`, which is its own stacking context. The static footer is an
  opaque band 72rem wide and slides over the foot of the drawing at the very end of a page.
- **Colour.** `--ink-faint` lines, `--rule` soft lines, and the accent as a fill on one or two
  small dots per drawing. Never a text colour, never behind text.
- **Two copies of the CSS**: `src/style.css` and `pageStyles()`. The geometry differs; the ink
  rules between `margin-art:ink` and `margin-art:end` are identical and
  `scripts/test/margin-art.test.mjs` (in `test:home`) fails the build if they drift, if a sport
  has no drawing, if a layer loses `aria-hidden` or `hidden`, or if a script appears.

## The landing page, /football/, the five-link footer and the legal-minimum About (founder, 3 Dec 2026)

This supersedes the front-page sections below wherever they disagree.

- **"/" is a landing page across every sport.** Top to bottom: the dark sport tab bar
  (`.sportnav-wrap--dark`, `--ink` ground), the scores strip, the front (`renderFront()` in src/render/home.ts: the newest Manchester United
  story as the lead, else the newest entry across every desk when no United story is under 14 days old
  (`pickLead()`, founder 6 Dec 2026), a column of four with thumbnails taking one per other sport
  first, and five Headlines, the newest stories not already on the page (founder 6 Dec 2026)), then video, the Dispatch, the shop and the Wire. Its h1 is the lead
  headline. Transfer stories show here labelled Football.
  **The row of sport tiles (`sportTiles()`, one live 3D object per sport) that sat between the tab
  bar and the scores strip was removed on 10 Dec 2026 (founder): "/" has no 3D icon now, and each
  sport's object lives in its own page header (see The sport icons).** The tab bar stays, on "/"
  and on every sub page.
- **/football/ is a second Vite page, `football/index.html`,** with the scores strip, an h1
  "Football" with the football's own icon beside it (moved from the strip on 10 Dec 2026), the desk links (Transfer Desk, Football Leagues, International
  Football), the football lead (`renderLead(2)`) and the Desk Brief. `vite.config.ts` has two inputs
  and one marker set per page; a missing or stray marker throws. `check-csp-hash.mjs` checks both
  files. The old /football/ alias in build-sport-pages.mjs is gone. `sportRoot()` sends the Football
  tab to /football/; football's `urlBase` stays "" because the feeds and the app key on it. No
  football URL moved and there are no redirects. The masthead menu lists one Football link.
- **Footer: About, RSS, X, LinkedIn, YouTube, nothing else,** on every page (`FOOTER_LINKS` in
  page-shell.mjs; hand copies in both Vite pages; `scripts/test/footer.test.mjs` walks dist). The
  taglines, LEGAL_LINE, the rights notices on long reads and RSS, and "© 2026 The ARCHV" are gone.
- **The Premier League notice sits beside every Premier League logo** (`plNotice()` after the
  /tables/ title, and a caption the /scores/ client adds under its Premier League heading from
  `data-pl-notice`), and once on /about/#notices.
- **/about/ holds the credits, the licence notices, Standards (#standards, #how-we-verify,
  #how-made), Corrections with the log (#corrections, #report, #log) and the privacy policy**
  (founder, 3 Dec 2026: legal minimum first, then "Restore both" the same day). Who makes it,
  getting in touch and the author profile stay off it. Standards is short: desks report from ESPN
  and other outlets in their own words, the lead fact carries a second independent named source,
  photos are free-licence Wikimedia Commons with credit, corrections are dated and logged. No
  betting line, no "not affiliated" line, no "original stylised artwork" line. /standards/ lands on
  #standards, /corrections/ on #corrections. The Organization JSON-LD carries publishingPrinciples,
  verificationFactCheckingPolicy, correctionsPolicy and actionableFeedbackPolicy (ORG_NODE and the
  index.html hand copy); funding and masthead stay off. Desk and answer bylines link "How this desk
  works" to HOW_MADE_PATH (/about/#standards). Every dated note paragraph ("Correction, <date>:",
  also Update, Revised, Revision) links its label to /about/#log through `noteLinked()` in
  scripts/shared/source-links.mjs; the archv-site-editor routine relies on those notes being
  visible. The Person's url stays josephbankole.ca.

## Several entries a day on the sport desks, baseball, and the lifted pause (founder, D-2026-12-03a)

- **Seven sports.** Baseball joined on 3 December 2026: `baseball` in both registries (src/data/sports.ts
  and SPORTS in page-shell.mjs), src/data/baseballDays.ts (starts empty), /baseball/, /feed/baseball.json,
  the tab and glyph (index.html hand copy included), public/sport-icons/baseball.glb and .svg built from
  scripts/icons/meshes.mjs, and a diamond in margin-art.mjs. No league logo anywhere.
- **Several entries a date.** A sport entry may carry `slug`. With one its page is
  /<sport>/questions/<date>/<slug>/; without, /<sport>/questions/<date>/ as before, so no live URL moved.
  Every generator builds a dated URL or folder through `entrySeg()` in page-shell.mjs, never from
  `entry.date` alone. day-data.mjs checks uniqueness on date plus slug and refuses a slug on a football
  lane. The commit script gives every new sport entry a slug. Feed entries carry `slug` (additive) and
  their `url` includes it.
- **The pause is lifted for the sport desks** (nfl, f1, tennis, golf, basketball, baseball, and
  since 10 Dec 2026 combat and hockey: `SPORT_DESKS` in entryGates.ts, eight in all):
  `indexDecision(e, today, sport)` in src/lib/entryGates.ts drops the G1 evidence check and the G6
  post-expiry rule for them; G9 and an explicit desk `index: "noindex"` still hold; G4 and G5 still warn.
  The commit script files them `index: "index"`, skips G2 and does not downgrade on G3. Football is
  unchanged. Pass the sport key wherever indexDecision is called (isIndexable reads it off the path).
  The six retro-noindex sport paths in scripts/data/retro-noindex.json were left alone: they are per-page
  decisions, not the default.
- **Entry photographs.** A sport entry may carry `photo` (EntryPhoto in worldCupDays.ts: src, square, alt,
  width, height, licence). entryArt() in both readers puts it first, with its credit; what leaves the site
  is whatever art the chain finds without it, or nothing. The feed maps it to the seven flat photo fields
  (app-art.mjs entryPhotoFields), and a photo may ride without `image`. Files go up with
  `archv-site-commit.mjs photo <image> <stem>`. The desk-facing spec is
  fifa.archv/sports-desks/ENTRY-SCHEMA.md.

## Combat and hockey, and the homepage icon row removed (founder, 10 Dec 2026)

- **Nine sports.** Two sections joined on 10 December 2026, each with a daily reporter desk on the same
  rules as the six sport desks above (D-2026-12-03a: several slugged entries a day, indexed by
  default, G1/G2/G3/G6 off, G4/G5 warn, G9 holds, optional Commons photo with credit):
  - **Combat** (`combat`): boxing and MMA, men's and women's, covered equally. /combat/,
    /feed/combat.json, entries at /combat/questions/<date>/<slug>/. The object is a pair of boxing
    gloves in the accent ramp with a paper wrist band and one plain seam: no lettering, maker's mark,
    logo or second body colour. Margin art: a square boxing ring, never an octagon cage.
  - **Hockey** (`hockey`): the NHL and the PWHL. /hockey/, /feed/hockey.json, entries at
    /hockey/questions/<date>/<slug>/. The object is a plain ink puck with its knurled band and a
    generic stick (paper shaft and blade, one band of tape): no league, team or maker's mark.
    Margin art: a generic rink, no centre-ice logo.
- **Where each one is registered.** Both registries (src/data/sports.ts and SPORTS in page-shell.mjs,
  order 7 and 8), SPORT_DESK_COPY (about and holding), src/data/combatDays.ts and hockeyDays.ts (start
  empty; the anchor line `export const <lane>Days: DayEntry[] = [` is what the commit script finds, keep
  it byte-stable), DAY_LANES in day-data.mjs, scripts/data-files.sh, SPORT_DAYS in src/render/home.ts,
  SPORT_DESKS in src/lib/entryGates.ts, BUILDERS in scripts/icons/meshes.mjs plus SPORT_ICON_ALT and
  SPORT_GLYPHS in markup.mjs (the GLB and SVG are committed under public/sport-icons/), FIELDS in
  margin-art.mjs, the tab rows hand-copied in index.html and football/index.html, EXTRA_URLS in
  build-content.mjs, DESTINATIONS in build-search.mjs, the sport lists in the About page, the author
  bio, llms.txt, the homepage meta and JSON-LD and ORG_NODE, and SPORT_KEYS in
  supabase/functions/_shared/sports.ts. **Deployed by hand on 10 Dec 2026** through the Supabase
  connector, checked byte for byte against c267d22: register-push v18, daily-push v18, health-probe
  v11 and scores-poll v13 (scores-poll reads SPORT_KEYS through _shared/push_guard.ts, so it counts
  too). Any future change to SPORT_KEYS needs all four redeployed. Daily-push isolates each sport, and
  a 404 or empty feed gives a null lead and a skip. Everything else (hubs, lane fronts, entry pages, feeds, RSS, sitemaps, search
  entries, CSP checks) loops over SPORTS and needed no edit.
- **AASA DONE 13 Dec 2026 (archv-app-weekly-update, founder's Roster note):** app 1.8.3 build 55 read READY_FOR_SALE on the ASC API, so `public/.well-known/apple-app-site-association` now lists /baseball/, /combat/ and /hockey/ dated Question Desk pages and the slugged `/<sport>/questions/<date>/*/` path for all eight non-football sports. The paragraph below is the history of why it waited.
- **Not done here, on purpose.** `public/.well-known/apple-app-site-association` still lists neither
  baseball nor any slugged `/<sport>/questions/<date>/<slug>/` URL; adding combat and hockey there
  before the app's Router knows them would open the app on a page it cannot show, so it waits for
  thearchv-app. **The Wire covers both since 10 Dec 2026 (branch feat/wire-combat-hockey):** `combat`
  and `hockey` are in SPORT_KEYS (schema.mjs) and four ESPN RSS sources are in sources.json:
  espn-boxing and espn-mma (sport combat, leagues boxing and mma) and espn-nhl and espn-pwhl (sport
  hockey, leagues nhl and pwhl), one story per source, same terms and filters as the other ESPN
  feeds. espn-mma and espn-pwhl are `sporadic` (each went days without a fresh item when checked),
  so a quiet day leaves them out without marking the edition partial. LEAGUE_ORDER in render.mjs
  shows boxing then MMA and NHL then PWHL as equals. The strip, like every strip, draws nothing on a
  day with no item for the sport. There are no tables for either sport yet. Shipped app builds
  ignore the two keys (SportLayout.wireShelf walks only the sports it knows) until the app adds them. Outside this repo the desks
  need `combat` and `hockey` in `../scripts/archv-site-commit.mjs` (the kind config, SPORT_KINDS,
  PHOTO_STEM_PREFIXES) and in `../sports-desks/ENTRY-SCHEMA.md`.
- **An empty hub is noindex and off the sitemap.** While a sport's day list is empty its hub is a
  one-line holding page, so build-sport-pages.mjs writes it `noindex,follow` and build-content.mjs
  leaves its sitemap row out (one test, the length of the day list). Both flip on the first build after
  the desk files. This covers any future sport too. The lane front keeps its canonical to the hub.
- **Hockey has official bodies, combat has none.** OFFICIAL_HOSTS in src/lib/entryGates.ts gained
  nhl.com and thepwhl.com and OFFICIAL_SPORTS is ['nfl', 'f1', 'hockey'], mirrored in
  `../scripts/archv-site-commit.mjs`, so one NHL or PWHL source carries a confirmed hockey fact with
  no G4/G5 warning. A combat entry still needs two sources.
- **The homepage's second bar is gone.** The `<section class="sportsbar">` with `<!--archv:sports-->`,
  `sportTiles()`, its CSS and its test went together (the SSR plugin throws on a missing or a stray
  marker, so the marker in index.html and the map in vite.config.ts must always change as a pair).
  The first bar, the sport tab row, stays on "/" and on every page.
- **Each sport page carries its own icon in its header, and only that one** ("own icon only"): the hubs
  and questions fronts already did (`sportIcon(sport.key)` beside the h1); /football/ now does too.
  See The sport icons for the tab-row scroll that nine tabs made necessary on phones.

## The feed contract (the iOS app depends on this)

`scripts/build-feed.mjs` runs after `vite build` and emits `dist/feed/*.json`,
schema `archv-feed/3` (bumped 2026-07-22 with the multi-sport expansion; additive over v2,
adding `sport` on every entry, per-sport feed files and a `sports` array in index.json —
`section` remains THE FEED KEY: transfer/worldcup/leagues for football, the sport key
nfl/f1/tennis/golf/basketball/baseball/combat/hockey for the other sports, never the lane key): every lane's entries carry `section`; the app renders shelves
feed-driven (an empty or missing lane simply does not render). As of Build 11, every
entry in the transfer, worldcup and leagues lanes (including the today lead/wrap,
which reuses the same objects) also carries `url`: the absolute canonical article URL,
`https://thearchv.ca/desk/<lane>/<date>/`, lane one of `transfer`, `world-cup`,
`leagues` (note World Cup's URL lane is hyphenated even though its `section` key is
`worldcup`). This was an additive-only change; `url` is optional and unknown to any
app build before it started reading it. Do not rename fields, do not remove
`section`, and version any breaking change (`archv-feed/3`) in lockstep with
`thearchv-app/Models.swift`. The app's working rules live in
`../thearchv-app/CLAUDE.md`.

**Long reads carry light markdown and a `url` (2026-09-11, additive).** Every Dispatch issue on
Substack is copied onto the site as a long read, word for word, links and formatting kept, so a
long-read body may now hold `## ` headings, `> ` quotes, `---` dividers, `- ` lists, `**bold**`,
`*em*`, `[text](url)` and `\X` escapes. **`src/lib/longreadMd.ts` is the only reader of that
syntax**: `longreadHtml()` for the /reads/ page and RSS (escapes first, writes only its own tags,
links only for http(s) or site-relative URLs), `longreadPlain()` for everything that wants words
(meta and JSON-LD description, read time, the RSS dek, the search index, the front-page accordion).
Never read a long-read body with a bare `split` again. The front page shows the three newest long
reads only; `/reads/` lists them all. `archive.longReads[]` in the feed gained `url`
(`https://thearchv.ca/reads/<slug>/`, from `readPath()`), and the body passes through unchanged
because the app renders the same markdown (thearchv-app `21a24fd`). The converter and the weekly
mirror live in `../dispatch/site-longreads/` (`substack_to_longread.py`).

**Links to our own stories in a day entry's body (29 Dec 2026, additive).** Desks file them as
`[words](https://thearchv.ca/...)` or as a bare address. An entry with at least one goes out with
`body` as the plain words (a bare address becomes the target's headline) and an optional
`bodyMarkdown`: the same paragraphs, each of our links as `[label](https://thearchv.ca/path)` and every
other character Markdown could read backslash-escaped, so inline-only Markdown gives exactly `body`
plus the links. Entries without one are byte-identical and carry no `bodyMarkdown`. `feedBody()` in
`scripts/shared/source-links.mjs` writes both, over the one parse the pages and RSS use;
`app-contract.test.mjs` reads every pair back. The feed's `body` is therefore not the filed text:
never copy it into an amend, take the body from the data file on main.

**`dist/feed/videos.json` (`archv-videos/1`, 2026-11-21, additive, a new standalone file).**
Written by `build-feed.mjs` outside the manifest loop, so `index.json` and every existing feed stay
byte-identical. Shape: `{ schema, fetchedAt, long[], shorts[] }`, each item
`{ id, title, published, url, thumb, thumbWidth, thumbHeight }`, in the front page's order (the
last seven days by views, then older ones newest first; `rankVideos()`; do not re-sort by date if
the shelf should match the site), up to six long-form and eight Shorts. `url` is the video on YouTube (`/watch?v=` or `/shorts/`), `published` and
`fetchedAt` are ISO UTC, and `thumb` is a site-relative path (`/media/videos/<id>.webp`, 800x450
for long-form, 405x720 for Shorts): prefix `https://thearchv.ca`. No view counts. With no snapshot
the file still ships with `fetchedAt: null` and two empty lists. It is the same list the front page
renders from, any video in `videos-hidden.json` left out (the list is empty; every upload shows). The app does not read it yet; if it embeds the player it
must follow YouTube's embed rules (see `src/components/videos.ts`) and the in-app-browser age
rating note in `../thearchv-app/CLAUDE.md`.

## The Wire and the daily tables (2026-09-26, branch feature/wire-site)

Design of record: `docs/wire-design-2026-09-26/design-final.md`. Code: `scripts/wire/`.

- **Content files** are `scripts/data/daily/wire.json` and `tables.json`: JSON, never executed,
  deliberately outside `loadDayData`, so Wire items never reach `feed.xml`, the news sitemap,
  search, `today.json`, `withAppArt` or `entryArt`. The desk commits them to main; both are in
  `DATA_FILES`. The seeds are empty and the pages render nothing from an empty file.
- **Two NEW feeds**, `dist/feed/wire.json` (`archv-wire/1`) and `dist/feed/tables.json`
  (`archv-tables/1`), written by `build-daily-feed.mjs` outside the manifest loop, so
  `index.json` and every existing feed stay byte-identical. Neither ever carries a top-level
  `days`, `lead` or `wrap` key (tested). Additive changes only; a breaking change is a new file
  name, and the old one keeps publishing.
- **Only permitted sources** (`scripts/wire/sources.json`). Headline and URL are the feed's own,
  byte for byte: the canonical URL is a dedupe key only. No summary, body, image, logo or crest
  is stored or shown. Nothing in this repo writes a note; a note is optional and
  `lib/grounding.mjs` refuses any note that asserts.
- **Calm by rule**: `check-wire-links.mjs` fails the build on a Wire link without
  `target="_blank" rel="noopener noreferrer"`, an off-registry or `/betting/` href, an `<img>` in
  Wire or tables content, or animation in the `wire:start`/`wire:end` CSS region.
- `/wire/` is noindex and out of every sitemap; `/tables/` is indexable. The web never says
  "today": it prints the edition date and "No new edition since then" when the build outlives it.
- Keys come from `FOOTBALL_DATA_TOKEN`, `BALLDONTLIE_API_KEY` and `ARCHV_JOLPICA_PERMITTED` only,
  read by name, never printed, never `VITE_`, never CI. Jolpica stays off until admin@jolpi.ca
  grants commercial use in writing.
- **Football needs no key** (Jan 2027). Without `FOOTBALL_DATA_TOKEN`, `tables/live-football.mjs`
  works the Premier League and Champions League tables out from the public `teams/<id>.json` files
  scores-poll writes (API-Football, refreshed at 00, 06, 12 and 18 UTC), at no extra API-Football
  request. They hold results, not standings, so **a points deduction goes in `DEDUCTIONS` by hand**.
  openfootball is the last resort.
- **`tables.json` on a schedule** (`.github/workflows/tables.yml`, Jan 2027), no key needed: 5:20 AM Montreal
  time, and again at 12:40 PM only if a table is not yet fresh that day. It runs `fetch-tables.mjs`, then
  `tables-guard.mjs` (a good table is never replaced by an empty or missing one), proves the file
  with a full build, commits `tables.json` alone to main and starts the deploy, which a push made
  with the workflow's own token does not do by itself. If a desk wrote `tables.json` while it ran,
  the desk's copy stands. A run that could not refresh a required table publishes the others, then
  fails and names the table. Pull requests that touch it run everything except the publish.
- Tests: `npm run test:wire` (node:test, fixtures only, no network), which runs inside `build`.

## Third-party logos: the Premier League logo (founder ruling, 21 Nov 2026)

(Club crests from Wikimedia Commons joined on 25 Nov 2026 under the same switch; see "Club crests"
below. The footer's trade-mark sentence covers both.)

His words: "downloaded, we are ok to use them" (the official set from https://logo.premierleague.com,
`PL_Digital_Positive.zip`). This supersedes "no competition logos" for the Premier League logo only.

- **One switch.** `THIRD_PARTY_LOGOS` in `scripts/shared/logos.mjs` turns every third-party logo on
  the site off; flip it, rebuild, deploy. The Premier League's terms ask for removal within 12 hours
  of a request, so that is the drill. The homepage bundle shows no logo, so nothing is mirrored in
  `src/`; if one is ever added there, mirror the constant and extend the check.
- **One file, untouched.** `public/logos/premier-league/PL_LOGO_COMPACT_DARK_RGB.png`, the purple
  (positive) compact mark, byte for byte as downloaded (sha256 in `scripts/data/logos.json`, the
  registry with owner, source, terms and the removal duty). Terms: purple on light grounds, white on
  dark (the site is light only, so only purple ships), resize only, never recolour, redraw, crop or
  animate. CSS sets `height: 24px; width: auto` (`COMP_LOGO_CSS`); markup only through `plLogo()`.
- **Where it shows, and only there.** Beside an existing "Premier League" label: the Premier League
  group heading on `/scores/` (client-side, keyed on the feed's `competition.key`, path handed over in
  `#scores[data-pl-logo]`) and the "Premier League table" title on `/tables/` (keyed on the block's
  `league`). Never in navigation, mastheads, section identity, the Wire, posters, storefront tiles,
  og or share cards, app feeds, or near the poster strip. `check-wire-links.mjs` allows that one
  `<img>` as the first child of `h3.tblock__title` and nowhere else in Wire or tables content.
- **The notice.** "© Copyright The Football Association Premier League Limited, 2016." and the
  trade-mark sentence are in `LEGAL_LINE` (page-shell, used by `footer()`, `build-content.mjs`,
  `build-day-pages.mjs`) and in the hand copy in `index.html`. The notice rides on the switch except
  in `index.html`, which is static.
- **The gate.** `scripts/check-logos.mjs` (end of `npm run build`) fails if anything under
  `/logos/` is referenced from posters, the shop, `dist/feed/`, RSS, sitemaps, og or twitter meta, or
  any page at all while the switch is off. `scripts/test/logos.test.mjs` (in `test:home`) covers the
  helper and the table renderer both ways.
- **Never:** Formula 1, NBA and WNBA logos, or any mark whose owner's own page says a written licence
  is needed (names in text only). Nothing goes to the app until the founder is asked again (Apple can
  ask for proof of rights there).

## Club crests (founder ruling, 21 Nov 2026 evening; D-2026-11-21b; built 25 Nov 2026)

His words: "we wont be doing emails, anything that specifically says you need a written license, dont
use, anything else that we can find in wikimedia, use". Read as: Wikimedia Commons files only.

- **No credit (26 Nov 2026).** Every crest is a public-domain file, which needs no credit, so the
  About page carries no crest list. Only files public domain in Canada as well: the Buffalo Bills
  and Kansas City Chiefs crests (US-only "no notice" tags) were taken off that day, and the
  Pittsburgh Steelers crest (same tag) after review.
- **Registry.** `scripts/data/crests.json` (`archv-crests/1`): per club the Commons file page, the
  upload URL, author, licence tag and name, the sha256 of the file in `public/logos/crests/` (byte
  for byte as downloaded), and the team `names` it answers to (football-data.org's "Manchester United
  FC", API-Football's "Manchester United", short forms). Never an en.wikipedia non-free upload, never
  NC or ND, never a fan redraw. The research and the rejected clubs are in
  `../photo-sourcing-2026-11-21/logos-commons.json`. A club with no Commons file has no crest.
- **Readers.** `scripts/shared/crests.mjs` (`crestImg()`, `crestMap()`, `normTeam()`), MIRRORED in
  `src/lib/crests.ts` for the homepage strip and in `crestKey()` inside `scores-client.js`, whose
  table `scores-script.mjs` embeds at `// @crests` (so the CSP hash covers it). Matching is exact
  after normalising case, accents, `&` and spacing; a miss draws nothing. `logos.test.mjs` fails if
  the three normalisers or the two switches drift.
- **Where.** Beside the name only: `/tables/` standings and match rows (and the sport hubs' tables
  strips), `/scores/` match rows, the homepage scores strip. 16 to 18px, `alt=""` (the name is right
  there), unaltered. `check-wire-links.mjs` allows `img.team-crest` in tables content and nowhere in
  the Wire.
- **Switch and gate.** `THIRD_PARTY_LOGOS` in `logos.mjs` AND `src/lib/crests.ts` turns every crest
  off with the Premier League logo. `check-logos.mjs` checks each crest's sha256, Commons file page and
  licence fields, and fails on any logo reference from posters, the shop, feeds, sitemaps, search,
  share-card meta, the sport icons or `/app/`.

## The live scores page, /scores/ (2026-10-13; match panels 2026-10-19)

A static shell (`scripts/build-scores-page.mjs`: markup, all of the page's CSS, CSP) and one inline
client that reads the public Supabase `live/` bucket in the browser (`scores.json`, `match/<id>.json`,
`days/`). The scores-poll Edge Function writes those files; its rules are in
`supabase/functions/README.md`. Noindex, out of the sitemap and search.

- **One inline script, put together from two files.** `scripts/shared/scores-client.js` is the client;
  `scripts/shared/scores-pitch.js` holds the pure lineup helpers (layout, rating join, colour checks),
  spliced in at the client's `// @include scores-pitch.js` line by `scripts/shared/scores-script.mjs`.
  The build hashes exactly that text and `npm run test:scores` (in `build`) tests exactly that text.
  `scores-script.mjs` throws on `</script` and on `<!--` in either file: the first ends the element
  early, the second makes `verify-csp-pages.mjs` (which strips comments before hashing) report a false
  mismatch. Helper names all start with `pitch`, and a test fails on a clash with the client.
- **An open match shows three panels** (founder, 2026-10-19): Summary (goals, cards, the top three
  ratings a side, unchanged), Lineups (one pitch, away at the top, home at the bottom, a shirt per
  player with number and rating, then substitutes) and Team stats (a table with split bars), side by
  side in a scroll-snap track with a tab row above. `?match=<id>&panel=lineups|stats` opens a panel.
  With neither lineups nor stats in the file, the summary shows alone, as before.
- **The track is trap 3's kind of element.** It carries `overflow-y: hidden` with a comment, no
  transform or translate may go inside it (pitch markings are centred with inset and auto margins), no
  `touch-action`, and no smooth `scroll-behavior` (only a tab press animates, and never under reduced
  motion). The client sets the track's height to the panel on show, so the taller panels beside it are
  clipped by that same `overflow-y`. Each `.scores__panel` is `position: relative`, the containing
  block for the hidden `.scores__sr` text inside it; without that the panels off to the side widened
  the whole page. With a match open, `document.documentElement.scrollWidth` must equal `clientWidth`.
- **The list rebuilds on every feed change**, so the client keeps `panelOf` (the panel on show),
  `heightOf` and the focused tab or panel, builds every open panel first and measures afterwards, so
  the page does not move. A rebuild waits while a finger is on a track. `enter()` resets all of it.
  Nothing new may carry `data-id`: the row toggle and `?match=` look elements up by it.
- **Shirts.** One plain T-shirt outline drawn as inline SVG, filled with the team's colour from the
  feed: no crest, sponsor, stripe, trim or pattern, nothing that copies a real kit. The rights line
  under "Editorial and rights lines" still binds, and anything kit-like added to the shirt would cross
  it. Team colours are data, checked as six hex digits by the mapper and again by the client, and never
  go into the token files. No colours (every file written before 2026-10-19 until a backfill) gives
  neutral shirts: ink at home, white away. The number is about 10.5px bold, so it needs 4.5:1 on its
  shirt: below that it becomes ink or white, and where neither reaches 4.5:1 (a mid-tone shirt) the
  digits get an outline in the other. A shirt below 1.4:1 on the pitch gets a muted-ink outline.
- **Colour fallback (2026-10-20).** A side with no colours in its file takes API-Football's own from
  `scripts/data/team-colours.json`, embedded in the client by `scores-script.mjs` (so the hash covers
  it): by team id, else by exact name among Premier League and Champions League teams, which is how a
  WSL side gets its men's club's colours (the API sends the WSL almost none; one alias maps "Tottenham
  Hotspur" to the PL's "Tottenham"), with the keeper neutral unless matched by id. File colours always
  win. Refresh with `npm run team-colours` (a network read, so never in the build), then commit the JSON.
- **Old files have no `grid`, ids or colours.** The pitch then comes from the formation plus the API's
  order (keeper first, then each line from the team's right, so each line is reversed), checked in the
  tests against the API's own grid for all ten recorded lineups. With neither a grid nor a formation
  that adds up, the starters are listed, not drawn. Ratings join a player by id, then shirt number,
  then exact name, because the API spells a player two ways ("R. Araujo", "Ronald Araújo"). Some
  ratings come with player id 0 and no number (WSL, "Jade Rose" for "J. Rose"), so last of all a
  lineup name "X. Surname" takes the one such rating with that initial and surname, or none.
- Ratings are labelled as API-Football's wherever they show (D-2026-10-13a): the summary heading and,
  on the lineups panel, the app's line "Ratings come from API-Football, not from The ARCHV."
- **The in-app Browser pane cannot test the swipe.** While it is hidden it runs no animation frames and
  fires no scroll events, so smooth tab scrolls and the swipe-follow logic do nothing there. Check those
  on a real phone, with trap 3's scroll-ownership measurement.

## Site structure: the page graph (site depth pass, 2026-07-09)

The site is a navigable graph, not one long homepage: home -> lane index -> article ->
onward. Three static page families sit under `/desk/`:

- **Home** (`/`) — a front page, not a brand statement, since phase 2A. The `<h1>` is the
  day's lead headline. The brand signal moved to the `<title>`, `og:site_name`, the masthead
  wordmark and the Organization/NewsMediaOrganization plus WebSite JSON-LD in `index.html`;
  that block is load-bearing now rather than decorative, so do not thin it out. **The desk
  bands left the page on 2026-10-13, so the section anchor ids (`#transfer-desk`, `#world-cup`,
  `#football-leagues`) are no longer in the DOM; `src/ui/movedAnchors.ts` redirects them to the
  lane index pages, because the app's fallback share links still use them.** The day rails and
  `src/components/dailyDigest.ts` are gone: cards are server-rendered by `renderBands()` in
  `src/render/home.ts` and each headline is a plain link, so the drag-versus-click threshold
  the rails needed no longer exists. Still true: no inline handlers, no client-side router.
- **Lane index pages** (`/desk/transfer/`, `/desk/world-cup/`, `/desk/leagues/`) —
  `scripts/build-lane-pages.mjs`, the section fronts. Every entry in the lane, newest
  first, as a full-width whole-card link to its article page. Runs in the build chain
  between `build-day-pages.mjs` and `build-article-pages.mjs` (see `package.json`
  "build"); the three lane URLs are in `dist/sitemap.xml`.
- **Article pages** (`/desk/<lane>/<date>/`) — `scripts/build-article-pages.mjs`, see
  below. Now also carry a "More from the lane" block (previous 3 entries, whole-card
  links, plus an "All <lane> stories" link to the lane index) and a prev/next
  chronological nav row.

Both lane and article pages share `scripts/shared/page-shell.mjs`: brand CSS, masthead,
footer, escaping helpers, the lane registry (`LANE_META`), and the three-desk text nav
(`deskNav()` — plain wrapping links to the three lane pages, present on both page types,
verified collision-proof at 320px). Keep both generator scripts pulling from this shared
module rather than re-inlining the CSS/masthead, so the two page types don't drift.

This pass deliberately added no CMS, no client-side router, and did not touch the
homepage hero/experience section, the nav's in-page scroll behaviour, or any
`src/data/*.ts` file.

## Per-article pages

`scripts/build-article-pages.mjs` runs after `vite build`, `build-content.mjs`,
`build-feed.mjs`, `build-day-pages.mjs` and `build-lane-pages.mjs` (see `package.json`
"build") and emits one static page per daily entry across all three
lanes at `dist/desk/<lane>/<date>/index.html` — this is the canonical URL the feed's `url`
field points at and what the app's canonical shares use. Pages are self-contained
(inline brand styles, PostHog snippet, self-hosted font faces), following the
`public/start/index.html` pattern rather than `content.css` (deliberate: these pages
do not depend on the hashed app bundle or the long-read article template). The script
also appends every article URL to `dist/sitemap.xml`, which by that point in the
chain already carries the static routes from `build-content.mjs` plus the rows appended
by `build-section-pages.mjs`, `build-reads-pages.mjs` and `build-lane-pages.mjs`. Run
order still matters, but this script is no longer the last link and no longer owns the
final sitemap: `build-search.mjs` runs near the end of the chain and appends the
`/search/` row after it. Anything new that appends rows has to run before that one. The
legacy day pages are not in the sitemap at all, deliberately, so `build-day-pages.mjs`
never touches the file.

Each canonical article page also gets a unique 1200x630 OG share card, generated at
build time by the same script at `dist/desk/<lane>/<date>/og.png` (satori +
@resvg/resvg-js, both devDependencies; headshots are converted webp -> png via sharp
because satori/resvg cannot read webp). The page's `og:image` / `twitter:image` point
at that PNG; if card generation fails for an entry the build logs it and that page
falls back to the static `/og.jpg` — a card failure never fails the build.

**The same card now covers the long reads, explainers and glossary entries (2026-10-12).** The
renderer lives in `scripts/shared/page-card.mjs` (`pageCard()`; the article pages' `ogCard()` is a
thin wrapper over it and its output is byte-identical to the old inline copy). `writePageCard()`
writes `og.png` beside `/reads/<slug>/`, `/explainers/<slug>/` and `/glossary/<slug>/` pages from
`build-reads-pages.mjs`, `build-content.mjs` (explainers whose frontmatter says `/og.jpg` only) and
`build-glossary-pages.mjs`, and og:image, twitter:image and the JSON-LD image all point at it,
`/og.jpg` on failure. It paints with resvg's `renderAsync`, and each family starts all its cards at
once, so the ~120 cards cost about 2 to 3 seconds per family instead of ~110ms each in series. The
section fronts (`/reads/`, `/glossary/`), finals and United pages keep `/og.jpg`.

**The cards are on the white system as of phase 2B, and `scripts/shared/card-brand.mjs` is
the only place their palette, fonts and wordmark live.** The per-article pair, the duel
cards in `build-duel-pages.mjs` and the site-wide `public/og.jpg` (`npm run og`, not part of
the build chain) all import it, so a shared link previews as the page it opens. Card fonts
are static TTF instances committed at `scripts/fonts/`: satori does not handle variable
fonts and cannot read woff2 at all, which is why `Anton-Regular.ttf` sits there as a TTF
decompressed from the very woff2 the site serves. Keep them static, and never point a card
at `public/fonts/`. The art on a card comes from the same `entryArt()` chain the page uses;
sharp converts webp to PNG on the way in because satori and resvg cannot read webp.
The 1080x1350 infogram story cards (`scripts/shared/infogram.mjs`) are deliberately still
navy: they are a founder-approved poster format, not a share preview of a page. Since 2 Dec 2026
their header draws the horizontal ON-DARK lockup (cream and yellow) from the committed master,
through `lockupOnDark()` in `card-brand.mjs`, in place of the old typed "THE ARCHV." (founder:
"i dont want to see the old logo anymore on the app"; the app's reader shows these cards).

Legacy day pages keep `/og.jpg` — they
are noindex and not worth the render time. Article pages also carry a share row
(native share, X intent, copy link) with PostHog events `share_native` / `share_x` /
`share_copy`; the masthead on article sub pages has no Shop button (founder call,
2026-07-09) and wraps instead of overlapping at narrow viewports.

Note: `scripts/build-day-pages.mjs` still separately emits legacy URLs at
`/desk/<date>/` (transfer only) and `/world-cup/<date>/` (World Cup only, no
`leagues` support). Those pages were not removed in Build 11 to avoid an
unreviewed URL cut, and stay unremoved (inbound links may exist). As of the
2026-07-08 review fix, they are demoted rather than coexisting as equals:
each legacy page's `<link rel="canonical">` points at its corresponding
`/desk/<lane>/<date>/` page (transfer -> `/desk/transfer/<date>/`, world-cup ->
`/desk/world-cup/<date>/`) and carries `<meta name="robots" content="noindex,follow">`,
and `build-day-pages.mjs` no longer appends its URLs to `dist/sitemap.xml` — only
`build-article-pages.mjs`'s canonical lane URLs are in the sitemap. This stops the
duplicate-content SEO split while keeping the legacy URLs live and crawlable
(just not indexed, and always pointing search engines at the canonical page).

## Player duels and the daily archive game (2026-08-04)

Two surfaces, one data seam, both in the same self-contained static page family as the article and
lane pages (shared `page-shell.mjs` masthead, footer, CSP, brand CSS).

- **`/duel/`** (`scripts/build-duel-pages.mjs`) is the picker plus every pairing as a plain link.
  **`/duel/<a>-v-<b>/`** is one pre-rendered comparison per pair, slug sorted alphabetically so a
  pair has exactly one URL. Each pair page emits its own 1200x630 `og.png` with the stat rows and
  the split bars **on the image**, via the same satori + resvg + sharp path as
  `build-article-pages.mjs`; a card failure warns and the page falls back to `/og.jpg` rather than
  failing the build. `?p1=x&p2=y` on `/duel/` is a supported entry point and resolves to the
  canonical pair path, because GitHub Pages serves one file per path regardless of query string,
  so a query-only design would give every argument the same social card.
- **`/guess/`** (`scripts/build-archive-game.mjs`) is the daily archive game: one historical player
  a day chosen by UTC date, four clues, five guesses, streak in `localStorage`. Data is
  `scripts/data/football/archive-players.json`, sourced from Wikidata (CC0, no attribution
  required). No images on that page by design, since most of those players have no banked
  illustrated head and inventing a face is forbidden.
- **The data seam is `scripts/shared/football-data.mjs`.** Nothing else reads a roster file or an
  API. Providers live in `scripts/shared/providers/`: `static-roster.mjs` is the default and
  validates its own JSON (including the two-named-sources-per-stat rule) and `api-football.mjs` is
  the live one, selected with `ARCHV_FOOTBALL_PROVIDER=api-football`. **The plan went Pro on
  2026-08-04: 7,500 requests a day, every season, and the paid-only parameters including `last`.**
  The old 2022-2024 free window is gone and `SEASON_GUARD` is now a typo rail rather than an
  entitlement check.
  **The calendar trap survived the upgrade.** API-Football labels a season by its opening year, so
  season=2025 is the completed 2025/26 campaign and season=2026 is 2026/27, which opens on
  **21 August 2026**. Ask for a season before its opening day and the API returns a healthy 200
  carrying internationals and no club rows, which reads as a working request until the card renders
  empty. `newestPlayedSeason()` in the provider is the guard: it defaults the season to the newest
  one actually played and warns rather than throws when a caller asks for a future one, since
  internationals are legitimate during a break. Do NOT default to `SEASON_GUARD.max`, which sits a
  year ahead on purpose.
  A build still never spends quota by accident: a cache miss is a hard error unless the run sets
  `ARCHV_FOOTBALL_ALLOW_FETCH=1`. Caches are committed under `scripts/data/football/cache/`.
  Hand-verification is no longer the only route to current-season numbers, but it earned its keep:
  the hand-checked roster had Haaland on 27 goals and 8 assists for 2025/26, and the API returns
  exactly those figures.
- **`scripts/shared/percentile-bar.mjs`** is a standalone component (no imports, brand colours
  inlined) so the carousel renderer can use the same two functions. It refuses a rank without a
  named pool, and draws no bar at all when there is no pool to rank against.
- Sitemap rows for both surfaces are derived in `build-content.mjs`'s `EXTRA_URLS` from the
  adapter, never hand-listed, so the sitemap grows with the roster. `verify-csp-pages.mjs` checks
  `/duel/`, `/guess/` and every pair page: the duel share row and the game's puzzle payload are
  per-page inline scripts, so their hashes are not constant across the family.

## documentShell, and the two parameters it refuses to default (2026-08-30)

`documentShell()` in `scripts/shared/page-shell.mjs` builds the `<!doctype html>` through
`</head>` for every generated page family. Before it, twenty hand-written heads across thirteen
generators each repeated the same twenty-five lines, and `max-image-preview:large` had to be
spelled out in twenty files; it is in one now. Generators still compose their own `<body>` and
their own JSON-LD. Only the head moved.

- **`robots`, `canonical` and `ogUrl` have no defaults and the function throws without them.**
  This is the rule the whole thing is built around, not a style preference. A defaulted robots
  value is how a noindex page ships indexable. `build-day-pages.mjs` is the page it protects:
  its legacy pages are `noindex,follow` AND name a canonical in a DIFFERENT family
  (`/desk/<date>/` -> `/desk/transfer/<date>/`), which is the 2026-07-08 duplicate-content fix
  recorded under "Per-article pages" above. `ogUrl` is separate because that same page's og:url
  is its OWN address while its canonical is not, and the sport lane fronts
  (`/<sport>/questions/`) make the opposite choice and point og:url at the canonical. Neither
  value can be inferred from the other. Pass `canonical: null` out loud where a page has none
  (the 404).
- **`ROBOTS_INDEXABLE` and `ROBOTS_NOINDEX_FOLLOW` are constants to pass, never defaults.**
  They exist so a new directive is one edit. Do not move either into the function signature as
  a default value: a default is inherited silently by whatever page is added next.
- **The CSP tag is built by the caller and handed in.** `cspMeta()` must keep being fed the
  EXACT inline script bodies that page injects. The duel share row, the archive game's puzzle
  payload and the article share and ladder scripts all embed per-page url and title, so their
  hashes are not constant across a family. `verify-csp-pages.mjs` is the net under that, not the
  design for it.
- **Two head shapes, and the difference is real.** The self-contained family ships PostHog,
  the self-hosted font faces and inlined brand CSS. The older content.css family (`build-content.mjs`,
  `build-day-pages.mjs`) links `/content.css` and ships none of the three, plus no RSS
  autodiscovery, no og:image dimensions and no `twitter:site`. Those absences are passed
  explicitly (`stylesheet`, `rss: false`, `posthog: false`, `fonts: false`, `styles: false`,
  `ogImageSize: false`, `twitterSite: false`) rather than inferred from the stylesheet.
- **Five pages are deliberately still hand-assembled**: the `/football/` courtesy alias in
  `build-sport-pages.mjs`, and the four About redirect stubs (`/standards/`, `/corrections/`,
  `/privacy/`, `/authors/joseph-bankole/`) written by `stubPage()` in
  `scripts/build-about-page.mjs`. Each is a noindex redirect stub with no og or twitter tags at
  all and its own inline `<style>`; `/football/` also has a narrower viewport, and each About
  stub carries one hashed `location.replace` script with the meta refresh in `<noscript>`.
  Putting them through the shell would mean parameters that exist for a handful of stubs. Each
  still writes its own robots and canonical out loud.
- One page carries og:image with no `twitter:image` (the glossary hub; `/standards/` was the
  other until it merged into `/about/`, which ships both) and is preserved that way with
  `twitterImage: false`. It reads as an oversight rather than a decision
  and is worth a separate call; it was not fixed in passing.

**Search descriptions stop at 155 characters (29 Dec 2026).** `sentenceDescription()` keeps a
single sentence over the cap whole rather than cutting it, so a long opening sentence still ships
long. The fix is a hand-written line, never a cut: `seoDescription` in a `content/` page's
frontmatter, on a glossary entry or on a football lane in `build-lane-pages.mjs`; a row in
`scripts/data/search-descriptions.json` for a dated desk entry or a long read, whose text the
desks own. A row stops applying when its standfirst changes. og, the JSON-LD and the visible page
keep the full text, except on glossary entries, where og and the meta description are one string.
`scripts/check-descriptions.mjs` runs near the end of the build and lists every indexable page
over 155. It warns and never fails.

## The About page, and where the trust pages went (2026-10-19)

Founder, 2026-10-19: "fewer sections, merge how we verify, standards, corrections, privacy, contact
and Joseph Bankole all to the About section". `scripts/build-about-page.mjs` emits one page,
`/about/`, in the self-contained page-shell family (documentShell, `masthead(NO_SPORT)`, footer,
pageStyles; its own CSS through `extraHead`). Sections in order: the lead and What we publish,
`#who`, `#how-we-verify` (with `#how-made`), `#standards` (with `#funding`), `#corrections` (with
`#report` and `#log`), `#privacy`, `#contact`, `#joseph-bankole` (with `#recent-work`,
`#long-reads`, `#explainers`). Every old fragment id was kept. It replaced the hand-built
`public/about/`, `public/corrections/` and `public/privacy/` and three generators
(`build-standards-page.mjs`, `build-author-page.mjs`, `build-corrections-log.mjs`).

- **The old URLs are generated redirect stubs**, written into dist by the same script after
  `vite build`: `/standards/` -> `#how-we-verify`, `/corrections/` -> `#corrections`,
  `/privacy/` -> `#privacy`, `/authors/joseph-bankole/` -> `#joseph-bankole`. Each is
  `noindex,follow`, canonical `https://thearchv.ca/about/`, out of every sitemap, and carries one
  hashed inline script that moves an allowed incoming fragment across with `location.replace`
  (`/standards/#how-made`, `/corrections/#report` and `#log`, the author page's three list ids).
  The meta refresh is the no-JS fallback and sits in `<noscript>` after the script, because a bare
  0-second refresh races the script and can drop the fragment. `verify-csp-pages.mjs` checks all
  four. **`/privacy/` must keep resolving**: it is the App Store privacy policy URL and the iOS
  app's Settings link (`AppConfig.privacyURL`); slashless `/privacy` is 301ed by Pages.
- **The privacy policy is a section now**, h2 "Privacy policy" with its own "Last updated" line,
  rendered from `PRIVACY_UPDATED` in `build-about-page.mjs`. Change the policy and change that
  constant with it (the policy promises as much). The policy's closing line (not affiliated with,
  endorsed by, or licensed by FIFA, any club, federation, competition, or player) stays: it is the
  only line on the page that names players, and `footer()`'s legal line is narrower.
- In-prose links on `/about/` are underlined (`.about__section p a, .log a`), because the
  page-shell family sets `a { text-decoration: none }` and the link colour against the body text
  is under 3:1. The breadcrumb, "On this page" and the author's link lists stay plain.
- **The corrections log** is gathered by `scripts/shared/corrections-log.mjs` (desk records in
  `src/data/*Days.ts`, `scripts/data/corrections-evergreen.json`, dated note paragraphs) and
  rendered at build time: the newest 25 rows and the total in `/about/#log` (where every note label
  links), and every row at `/about/corrections/`, grouped by month (`#december-2026`). That page is
  indexable and in the sitemap with the newest row's day as lastmod. Over 500 KB the build warns:
  split it into `/about/corrections/<yyyy-mm>/` and keep a heading per month on the index.
  The AboutPage `dateModified` is the later of the newest row's date and `PRIVACY_UPDATED`.
- **The author name is FROZEN as "Joseph Bankole"** (founder ruling 2026-08-04). Never vary
  it, and never introduce "Fola Bankole" anywhere on the site.
- **`AUTHOR_URL` is `/about/#joseph-bankole`**; the Person `@id` deliberately stays the legacy
  `https://thearchv.ca/authors/joseph-bankole/#person` (an id is a name, not a link, so the
  entity does not churn). Desk pages carry The ARCHV Desk byline and an Organization author
  (Decision 1, 2026-09-23); `HOW_MADE_PATH` (`/about/#how-made`) is their "How this desk works"
  link. josephbankole.ca stays in `AUTHOR_SAMEAS`. The bio and the derived lists live in
  `scripts/shared/author-profile.mjs`; the list is headed "Latest from The ARCHV Desk" and must
  never claim the desk's work as his.
- The lists are derived from the same day data the article pages use and from `content/`, so
  nothing on them is hand-listed and no link can rot into a 404.
- **No founder headshot exists in this repo.** The profile falls back to the brand crest and
  says so in the build log. Drop a real one at `public/heads/joseph-bankole.webp` and the
  script picks it up with no other change. Do not generate a face: the site's imagery rule
  forbids it.
- `index.html` carries a hand copy of `ORG_NODE` (founder and the policy URLs); change page-shell
  and change it too. (It also copied `trustLinks()` until the footer trust row went on 2026-10-20.)

`max-image-preview:large` rides on every indexable page family's robots meta (article,
lane, sport, glossary, about, duel, guess, the long-form content pages, the
hand-built `public/` pages and the homepage). The `noindex` families (legacy day pages,
`/football/`, `/desk/`, `/world-cup/`, the four About stubs, lab) are deliberately untouched.

## Tier 0 design pass (2026-08-04, rolled back and re-landed the same day)

Semantic token layer, softened shadows, mono micro-labels, a dot-grid field, edge-fade
masks on the horizontal scrollers, and one IntersectionObserver reveal. Founder-approved
Tier 0 only from the deep-dive report. Four things to know before touching it:

- **The semantic token layer survived; its values did not.** This section used to say "the
  palette did not change and must not", and that was true of Tier 0 and is not true now.
  Phase 2A (2026-08-09) repointed every one of these names at the white system, which is
  precisely what the layer was for: `--text-primary`, `--bg-main`, `--border-main`,
  `--accent` and the rest are still the names to write against, and they now resolve to
  `--ink`, `--bg`, `--rule` and `--accent-ink`. The current values and the duplication list
  are under "What this site is" above, which is the authority. Adding a sixth hue is still a
  brand break rather than a refactor.
- **THE REVEAL IS GONE, REMOVED DELIBERATELY IN PHASE 3 (2026-08-09).** `src/anim/reveal.ts`,
  its `initReveal()` call in `src/main.ts`, the `[data-inview]` rules in `src/style.css` and the
  `--reveal-dur` / `--reveal-step` tokens all went in one commit. It was not broken and it was
  not in the way; it had simply run out of work. The mechanism was only ever allowed to touch
  markup the bundle created itself, and phase 2A moved the front page to build-time render, so
  by the time this pass ran `initReveal()` queried `[data-inview-group]`, matched zero elements
  and returned. A mechanism that finds nothing is not a feature in reserve, it is a thing the
  next reader has to work out is dead.
  **The CSS went with the script rather than being left inert**, because its resting state was
  `opacity: 0`. Leaving the rules behind would have left a loaded weapon: put `data-inview` on
  server-rendered markup with no script left to switch it on and the content is invisible for
  good. The removal note lives in `src/style.css` where the block used to be.
  **What the reveal is remembered for survives, and it is the important half.** The first
  version translated the card down 16px at rest. That is the declaration that broke homepage
  scrolling on a phone and forced the 2026-08-04 rollback; trap 3 above is the full account, and
  it is the authority. The guard it produced, `overflow-y: hidden` on `.sportnav` (the poster
  `.rail` that also carried it was removed on 2026-10-12), is still in force and stays in force. A downward transform on anything inside a horizontal
  scroller is the mistake not to repeat, whatever mechanism happens to apply it. Any future
  reveal starts from that, not from a resurrected `reveal.ts`. The static page family gets the
  CSS half of Tier 0 and never had a reveal, by design: it ships no bundled JS. (Since
  2026-11-21 it ships one self-hosted module, `/sport-icons/icon.js`, on the sport pages only. That
  module transforms nothing in the page and is not a reveal; see "The sport icons".)
- **Reduced motion is a designed state, not a disabled one.** `[data-inview]` resolves
  straight to its finished state under both `prefers-reduced-motion` and the
  `.reduced-motion` class the early bootstrap sets. The edge-fade masks drop on
  `:focus-within` so a keyboard user never sees the focused control faded out.

The deep editorial shadows this pass left alone, on the poster frames and the lightbox, went
with the poster rail on 2026-10-12. The homepage poster tiles carry no shadow of their own.

## Editorial and rights lines (site side)

Content rules live in `../EDITOR_STANDARDS.md` (including the REPORTED single-source
tier and the append-only archive-correction rules, ratified 2026-07-03) and
decisions of record in `../CANONICAL-CONTEXT.md`. Imagery: brand-illustrated
headshots in `public/heads/` (240px webp, committed via the `head` mode of
archv-site-commit.mjs, never overwrite an existing face, the single exception being
a replacement that has been audited against a confirmed photograph of that player
and approved by the founder on that audit, which always archives its predecessor to
`_superseded/` first; carve-out founder-approved 2026-08-05, and the same day's
Alex Scott case shows why the audit comes first: the candidate failed it); no club
crests, kits or FIFA marks anywhere, and no photos other than the credited free-licence Commons
photographs under "Photographs" above (founder ruling, 21 Nov 2026) and the Commons club crests and
Premier League logo under "Club crests" and "Third-party logos" (D-2026-11-21b), which sit beside a
team or competition name and never on anything sold or shared out.

The ARCHV club badges in `public/media/illustrated/` are not an exception to that last line.
They are our own typographic disc, designed here, and the set is Leeds United, Manchester
United and Paris Saint-Germain only. It grows per fixture through `build_badges.py` in
`../match-covers/carousel/`, which requires the founded year to be verified against two named
sources or left off. Do not hand-add a badge file to this repo to fill a gap on a card.

## The quote posters and the app storefront (2026-10-04)

`scripts/quote-posters/render.py` draws the typographic Manchester United quote posters from
`scripts/quote-posters/lineup.json` (Archivo Black, Marcellus 700, THE ARCHV. wordmark from two
committed alpha masks, Pillow only). It is NOT in `npm run build`. **Two posters are listed: Good
enough, old enough, on the converted tote listing 4517424545, and the red Busby poster
`never-second` ("Only the best would be good enough."), listing 4594017483, cleared on 12 Oct 2026
(D-2026-10-12b) once it was redrawn with MANCHESTER as the top line and the quote's Manchester United
sentence left off the art.** Its `lineup.json` entry carries a `cleared` note instead of a `hold`.
The other four are held because each would print a registered trade mark on the art (MANCHESTER
UNITED inside a quote, SEAGULLS, GLORY GLORY MAN UNITED and THEATRE OF DREAMS), and each held entry
in `lineup.json` carries a `hold` string naming the registration. A full run skips every held poster;
`--only <slug>` still draws one by name, for the record, never for a listing or for this repo.

Print files are never committed: this repo is public and a print file is the product, so the
founder's Mac renders them into `ARCHIVE-PACKS`. The only quote-poster art here is the two listed
posters' 600x900 storefront thumbnails, `public/shop/quote-good-enough-old-enough.webp` and
`public/shop/quote-only-the-best.webp` (the Busby thumbnail, committed 12 Oct 2026). No art of a
held poster is committed, thumbnails and contact sheets included.

`scripts/storefront-items.json` feeds the app's `dist/feed/storefront.json`. **Since 2026-11-25 it lists
the shop.thearchv.ca range (the nine Christmas 2026 sweatshirts and the four skyline final posters,
names and CA$ prices copied from https://shop.thearchv.ca/products.json) and its `shopUrl` is
https://shop.thearchv.ca.** Both quote-poster listings (4517424545 and the Busby 4594017483) were among
the fourteen Etsy listings deactivated that day, so they and their thumbnails are gone from the site;
the history above is the record. A quote poster goes into the feed again only once a listing is live
and its art clears the rule below.

**The front-page shop section (founder, 25 Nov 2026: "the websites from the archv section should be
removed as well since its stale, we can instead highlight our seasonal items and link to the shop,
same with the app").** The old "From the archive." block (four Etsy poster tiles) is now four product
tiles from shop.thearchv.ca, filled by `renderCovers()` in `src/render/home.ts` from
`scripts/data/seasonal-tiles.json` (kicker, title, lede, the range link and the tiles carrying a
`home` order). The section keeps `id="archive"` and the archive classes, so the CSS did not move.
`build-feed.mjs` publishes the same four, title and lede as `/feed/home-covers.json` for the app.
Tile images are the shop's first product photo at 900x675 WebP (square photo centred on its own
white ground), metadata checked empty (exiftool; `clean_file.py` has no WebP branch and corrupts a
WebP it is given, so never run it on one). App behaviour, read from the app repo on 2026-11-25:
1.6.3 trusts etsy.com and shop.thearchv.ca purchase links, so it shows the seasonal covers and the
shop storefront; 1.6.2 trusts etsy.com only, so it drops every shop item and draws no covers section
and no storefront shelf (no crash), and its Buy Here falls back to its own built-in link.
**Etsy is gone (founder, 3 Dec 2026: "Remove Etsy").** shop.thearchv.ca is the only shop: every
purchase link, `shopUrl` in both feeds included, points there, and Etsy is off the schema.org
`sameAs` lists, the posters page, the about and support copy and the start page's CTA binder.
`home-covers.json` moved its `shopUrl` to shop.thearchv.ca that day, so the live 1.6.3 app shows its
hardcoded label "All prints in the Etsy shop" over a link to our shop until the app build that
renames it ships. The `etsy_click` event and the `'etsy'` store value stay in `src/analytics.ts`
because the dashboards read those names; they simply stop firing. Never rename them, and never add
an Etsy link back. `scripts/test/home-feeds.test.mjs` checks the block and both feeds.
`scripts/check-no-etsy.mjs` runs after the last page builder in `npm run build` (after
`build-noindex-list.mjs`) and fails if any built page or feed (.html, .json, .xml, .txt) links one of
the deactivated listings or contains `etsy.com` at all; `test:home` runs too early in the chain to see
most pages, which is why the walk moved there (review, 3 Dec 2026). JS bundles are not scanned,
because the `etsy_click` selector in `src/analytics.ts` names `etsy.com/listing`. (Until 3 Dec 2026 Etsy links used the Share & Save form,
`https://thearchvca.etsy.com/listing/<id>`, D-2026-10-04b.) `index.html` carries
Pinterest's `p:domain_verify` meta for the thearchv.ca claim; leave it in place or the claim drops.

**The art rule (D-2026-10-04a; founder, 4 Oct 2026: "anything that is a registered trademark, do
not use", scoped "Strict on art, name in copy").** Nothing registered as a trade mark is printed on
quote-poster art. "Manchester United" stays in listing and pin copy and stays off the poster, which is
why the Good Enough top line reads MANCHESTER with no context line. The rule covers the quote posters;
whether it reaches the 21 match posters is an open founder question. Two more art rules differ from
the match posters: the quote posters carry no quotation marks, and they use contractions. Decision,
research, the 4 Oct outcome and the Etsy copy: `docs/quote-posters-2026-10-04/`.

## Open site work

**The news-product rebuild, phases 2A and 2B (2026-08-09).** Branch
`feature/news-product-phase2`, not merged as this line was written, so read it as the state
of that branch rather than of main. 2A flipped every page family onto the white token
system, brought in Anton, and moved the front page from JS-built rails to build-time render.
2B put the illustrated registry behind every article and card template, server-rendered the
legends wall and the long reads, re-arted the share cards to match, and swept the last
hard-coded navy out of the generators. What it did NOT do, and what a later pass should pick
up: the ARCHV badge set is three clubs, which is why a card about Newcastle United gets no
mark. The infogram story cards are still navy, and that is deliberate rather than outstanding
(a founder-approved poster format, not a share preview of a page); their header has carried the
on-dark horizontal lockup since 2 Dec 2026. **The crest is DONE as of
2026-08-09 — see the crest section below.**

## The identity of 29 November 2026 (supersedes the crest below)

The founder approved a new identity on 29 November 2026: a bar beside THE over ARCHV (stacked), one
line with a small raised THE (horizontal, for headers), and the bar and A (monogram). Kit and
generator: `../brand/identity-2026-11-29/v2/`. The vector masters (outlined type) are copied
unchanged into `scripts/brand/identity-2026-11-29/`, and that copy is what the build reads (trap 0).
Never redraw the mark in this repo; make a missing size or colourway in the kit and copy it in.

- `scripts/build-crest.mjs` is still the only thing that makes a brand asset. It writes the lockup
  SVGs to `public/brand/archv-*.svg`, the favicon set (red tile, yellow stripe, cream A:
  `favicon.svg/.ico/.png`, `apple-touch-icon.png`, `brand/archv-icon-{192,512}.png`,
  `site.webmanifest`), the Organization logo `brand/archv-logo-512.png`, and the legacy
  `crest-badge*` and `logo-badge*` names, which now carry the new monogram padded so a circle
  crop keeps it whole (outside pages and old shares link those names).
- Every masthead draws `/brand/archv-horizontal-on-light.svg` as an `<img alt="The ARCHV">`
  inside the home link: `index.html` (sized by `.wordmark__lockup` in `src/style.css`, 30 to 49px
  tall, which keeps the row at 99.5px at 1440 and 119.6px at 390), and at 32px in `masthead()`
  (page-shell), `build-content.mjs` and `build-day-pages.mjs` (rule in `pageStyles()` and
  `public/content.css`), which keeps those rows at 83.2px. The five hand-built pages under
  `public/` (`/app`, `/start`, `/quiz`, `/support`, `/dispatch`) carry the same image in place of
  the old Fraunces "The ARCHV." text. The front-page footer draws the stacked lockup.
- Share cards: `wordmark()` in `card-brand.mjs` returns the horizontal lockup as a PNG data URI
  (master read in `scripts/shared/brand-lockup.mjs`, so the satori guard test still holds).
  `public/og.jpg` is the kit's link-preview image, converted by `npm run og` (`make-og.mjs`).
- Infogram story cards (founder, 2 Dec 2026: "i dont want to see the old logo anymore on the
  app"; this supersedes the 29 Nov note that they kept their own type): the header draws the
  horizontal ON-DARK lockup at 48px tall, `lockupOnDark(48)` in `card-brand.mjs` rasterising
  `archv-horizontal-on-dark.svg` (read in `brand-lockup.mjs`) to a PNG data URI that
  `build-infograms.mjs` passes into `infogramTree()`, so `infogram.mjs` stays free of the render
  stack and the satori guard test still holds. The lane label stands on the lockup's baseline.
  The navy poster format itself stays, and the fallback portrait is the on-dark monogram
  (`crest-badge-ink@512.png`, built from `archv-monogram-on-dark.svg`), drawn bare at 200px with
  no gold ring: a ring round our own mark reads as the retired disc crest. Real headshots keep
  the ring. The lane label, header rule and ring stay on the muted gold `#C9A14A` beside the
  lockup's `#FFD85F`; moving them to the new yellow is the founder's call.
- Not changed on purpose: the `/lab/` landing page's letter-by-letter wordmark animation and its
  room text are untouched.

## The crest, and the one rule about it (2026-08-09; superseded 29 Nov 2026, see above)

The mark is **option 02, the monogram**, founder-picked from `../brand-crest-2026-08/`: one
Anton A at full field height, its crossbar overprinted by an accent rule, the name moved out to
the ring. It replaced the navy disc with the double gold ring and the football in the middle,
which was both the wrong colour system after phase 2A and the wrong sport after 22 July.

**`scripts/build-crest.mjs` is the only thing allowed to make a crest asset.** It runs in
`npm run build` before `vite build`, and on its own as `npm run crest`. Before it existed,
`brand-assets.mjs` built the two `logo-badge` files and **nothing at all** built the five
`crest-badge` files or any favicon: they were made by hand, off-repo, so a brand change meant
redoing that by hand and hoping. Fourteen assets now come off one source (the fourteenth,
`logo-badge-68.webp`, is the 2x masthead mark the page shell and content.css pages load since
2026-10-12 instead of the 512px PNG). Do not hand-edit a
file in `public/brand/` or a favicon; edit the SVG and re-run.

- Source of truth: `scripts/brand/crest-monogram-{light,ink}.svg`. Same geometry, two
  colourways, both needed. On the ink ground the wordmark's THE/ARCHV colour split cannot clear
  AA, so the dark colourway is its own drawing rather than a filter over the light one.
- Every element carries a `data-crest` role, and the generator cuts two variants by keeping or
  dropping roles. **full** is everything, for 192px and up. **compact** drops the ring type, the
  dots and the keyline, for 180px and down: ring type stops being legible around 120px and the
  2.5px keyline is a sixteenth of a pixel at favicon scale, so at small sizes they are not
  detail, they are grey. That is why the mark still reads at 16px.
- The `ground` role is the full-bleed square behind the disc. Dropped for in-page crests, so
  they sit on white or on the sunken grey with no visible corner. Kept for the favicons and the
  apple-touch icon, because iOS composites a transparent touch icon onto black.
- **The `crest-badge*` family is the light colourway and the `crest-badge-ink*` files are the
  dark one.** Two surfaces are still dark by design and read the ink files: the infogram story
  cards and the `/lab/` landing page, which declares its own dark `:root`. Point a new dark
  surface at `crest-badge-ink@512.png`, never at `crest-badge@512.png`.
- Alt text is "The ARCHV monogram" on every crest `<img>` on the site, with the single
  deliberate exception of the `/lab/` room crest, which is `alt="" aria-hidden="true"` because
  the wordmark beside it already names the brand. `check-img-alt.mjs` documents that exclusion.
- The retired navy marks are archived at `scripts/brand/_superseded/` with a note. They sit
  under `scripts/` rather than `public/` on purpose: Vite copies `public/` into `dist/`, so
  keeping them there would publish about 1.2 MB of dead weight to every visitor. **The dead weight that list also named is cleared as of phase 3 (2026-08-09):**
`three` and `@types/three` are out of `package.json`, `src/components/giantKillers.ts` is
deleted (its data file stays, `scripts/build-feed.mjs` reads it), and `src/anim/reveal.ts` is
removed with its CSS — see the Tier 0 section for why and what survives.

**Phase 3, the retention pass (2026-08-09).** Site search at `/search/`
(`scripts/build-search.mjs`, a build-time JSON index at `/search-index.json` and a vanilla
client at `/search/search.js`, no third party, no inline script), a dated "Today at the desk"
strip on the front page, word-count read times from one shared helper
(`src/lib/readTime.ts`), and an inline Dispatch capture on every article page. Details in the
sections above and in each file's header comment.

The entries below predate the rebuild. Their decisions still stand; their descriptions of
the homepage do not.

- Football Leagues SECTION UI: DONE (commit `54ebe0c`). The homepage carries a
  `#football-leagues` section with its section-index header linking to `/desk/leagues/`
  and a `#leagues-days` day-rail wired through the shared `initDailyDigest(...,'leagues')`
  path (src/main.ts), same component, cap and drag behaviour as the transfer and
  world-cup rails; the section is registered in the scroll-spy nav (src/ui/chrome.ts).
  Ordered FIRST (Leagues, Transfer Desk, International Football) per founder decision
  D-2026-07-07, which set the shelf/section order and which CANONICAL-CONTEXT.md carries;
  the site order mirrors the app on purpose. (This line previously read "no visible
  Leagues section yet" from a stale 2026-07-11 backlog note; corrected 2026-07-15.)
- Per-article pages for daily entries: DONE (Build 11, W1). Every transfer, World Cup
  and leagues entry now has a canonical page at `/desk/<lane>/<date>/`, wired into
  the feed's `url` field and linked from the homepage day-rail cards. See "Per-article
  pages" above. Legacy `/desk/<date>/` and `/world-cup/<date>/` retire-or-keep
  decision: CLOSED-BY-DECISION — KEEP permanently. They are noindexed and
  cross-canonical to the lane-scoped URLs (see "Per-article pages" above), so
  they carry no SEO cost; retiring them would 404 old shares for zero benefit.
  Founder-ratified via `../DEV-CLOSEOUT-2026-07-11.md` (2026-07-11).
- Site depth pass (SITE-DEPTH-PLAN.md, founder approved 2026-07-09): DONE. Lane index
  pages (`/desk/transfer/`, `/desk/world-cup/`, `/desk/leagues/`), whole-card homepage
  day-rail links with drag-vs-click discrimination, homepage section headers linking to
  their lane pages (anchors unchanged), and article-page "more from the lane" +
  prev/next + three-desk nav. See "Site structure: the page graph" above. Not done in
  this pass, deliberately: no CMS, no client-side router, no nav redesign beyond the
  header links, no search.
