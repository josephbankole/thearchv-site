/* build-feed.mjs — emits the JSON content feed the iOS app reads.
   Runs AFTER `vite build` (see package.json). Output dir defaults to ./dist/feed, override with FEED_OUT.
   The feed is generated FROM the same src/data/*.ts files the website renders, so web and app cannot
   drift: one deploy updates both. The app fetches these on launch / pull-to-refresh, with the CDN's
   ETag handling cheap polling and index.json's buildHash giving an app-level "did anything change".
   The typed data comes in through scripts/shared/day-data.mjs, which is the one place in this
   repo that bundles src/data/*.ts into something a .mjs build script can import. */
import { writeFileSync, mkdirSync, statSync, readFileSync, existsSync, readdirSync, unlinkSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { byDateDesc, LANE_META, SPORTS, laneByFeedKey, articlePath, entrySeg } from "./shared/page-shell.mjs";
import { loadDayData } from "./shared/day-data.mjs";
import { infogramEligible, infogramAlt, infogramRelPath } from "./shared/infogram.mjs";
import { withAppArt, entryPhotoFields } from "./shared/app-art.mjs";
import { resolveLongReadSport } from "./shared/longread-sport.mjs";
import { storyTitles, feedBody, shortNoteSources } from "./shared/source-links.mjs";
import { loadVideos, VIDEOS_SCHEMA } from "./videos/lib.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = process.env.FEED_OUT || join(ROOT, "dist", "feed");
// The dist root where build-infograms.mjs wrote dist/desk/<lane>/<date>/infogram.png (matches
// build-article-pages.mjs's OUT). Independent of FEED_OUT so the existence check below still
// finds the PNGs when the feed output dir is overridden.
const DIST = process.env.CONTENT_OUT || join(ROOT, "dist");
// v3 (multi-sport, 2026-07-22): every day entry additionally carries `sport`; new per-sport
// feed files (nfl/f1/tennis/golf.json) join the set; index.json gains a `sports` array. This is
// a strict key-superset of v2 — no existing key changed shape — and FeedClient.swift ignores
// unknown keys and never reads the schema string, so old app builds decode v3 unharmed.
const SCHEMA = "archv-feed/3";

/* ---------- the typed data, through scripts/shared/day-data.mjs ----------
   That module is the one loader for src/data/*.ts and it owns the newest-first sort every
   downstream feed and the "today" lead-story pick below assume. The rest of what this script
   needs — the app's poster list, the legends wall, the essays and the giant-killers block — comes
   off the same bundle as named extras. */
const {
  transferDays, worldCupDays, leaguesDays, sportDays: SPORT_RAW,
  posters, legends, longReads, upsets, giantKillersIntro, giantKillersOutro, readPath, longreadParagraphs,
} = await loadDayData({ extras: ["posters", "legends", "longReads", "giantKillers", "readSlug", "longreadMd"] });

/* ---------- compose the feeds ---------- */
const SITE = "https://thearchv.ca";

/* Long-read sport tags (2026-10-28): the entry's own `sport`, else the backfill table. */
const longReadSport = (r) => resolveLongReadSport(r, readPath(r.title), { warn: (m) => console.warn(`[build-feed] ${m}`) });
// Lane segment in the article URL differs from the internal `section` key for World Cup
// (section "worldcup", URL lane "world-cup"). The mapping lives on LANE_META.feedKey in
// page-shell.mjs — declared once, derived here (2026-08-12 review).
const LANES = Object.fromEntries(Object.entries(laneByFeedKey));
const articleUrl = (section, date) => `${SITE}${articlePath(section, date)}`;

// Additive infogram fields (INFOGRAM-PLAN.md P3, schema archv-feed/3): attach
// `infogram` (site-relative PNG path) + `infogramAlt` (one plain sentence) to an entry ONLY when
// build-infograms.mjs actually wrote the PNG for it. Checking the file on disk — not just
// eligibility — is the OG-card discipline: the feed never advertises an image that was not
// generated (a render that failed and was skipped simply carries no field). Any entry a build
// before this started reading the field, or an offline cache, decodes fine — the fields are
// optional and unknown to older app builds.
function withInfogram(entry, section) {
  const urlLane = LANES[section];
  if (!infogramEligible(entry)) return entry;
  if (!existsSync(join(DIST, "desk", urlLane, entry.date, "infogram.png"))) return entry;
  const label = LANE_META[urlLane]?.label ?? section;
  return {
    ...entry,
    infogram: infogramRelPath(urlLane, entry.date),
    infogramAlt: infogramAlt(entry, label),
  };
}

// The app feed carries an entry's fields as they are, publishedAt and updatedAt included (additive,
// and unknown keys are ignored by the app's decoder). The one field kept out is `corrections`
// (search plan G12, 2026-10-04): it holds each amended entry's replaced text for the corrections
// log (/about/#log), which would double the size of a corrected entry in a feed the app downloads every day.
function feedFields(d) {
  const { corrections, ...rest } = d;
  return rest;
}

// Links to our own stories inside a body (29 Dec 2026): `body` goes out as the words a reader sees and
// an additive `bodyMarkdown` carries the links, the same pair the long reads ship. An entry with no
// such link is untouched. Applied last, so the art match below still reads the body as filed.
const STORY_TITLES = storyTitles([
  { base: `/desk/${LANES.transfer}/`, days: transferDays },
  { base: `/desk/${LANES.worldcup}/`, days: worldCupDays },
  { base: `/desk/${LANES.leagues}/`, days: leaguesDays },
  ...SPORTS.filter((s) => s.key !== "football").map((s) => ({ base: `/${s.urlBase}/${s.lanes[0]}/`, days: SPORT_RAW[s.key] || [] })),
], entrySeg);
const withStoryLinks = (entry) => ({ ...entry, ...feedBody(shortNoteSources(entry.body), STORY_TITLES) });

// Today = newest dated entry across Transfer Desk + World Cup + Leagues, lead + the next four cards.
// (today.lead/wrap reuse these same tagged objects, so the infogram fields propagate there too.)
// v3: every day entry gains `sport` (resolved here, always populated, so the app never has to
// know about the absent-means-football default). Football's three lanes are sport "football".
// `image` is the app's only card art: withAppArt swaps in the app-grade portrait (or drops a
// sub-600px one) and fills it from the illustrated registry when the desk filed none.
// See scripts/shared/app-art.mjs.
const transferTagged = transferDays.map((d) => withStoryLinks(withAppArt(withInfogram({ ...feedFields(d), section: "transfer", sport: "football", url: articleUrl("transfer", d.date) }, "transfer"))));
const worldCupTagged = worldCupDays.map((d) => withStoryLinks(withAppArt(withInfogram({ ...feedFields(d), section: "worldcup", sport: "football", url: articleUrl("worldcup", d.date) }, "worldcup"))));
const leaguesTagged = leaguesDays.map((d) => withStoryLinks(withAppArt(withInfogram({ ...feedFields(d), section: "leagues", sport: "football", url: articleUrl("leagues", d.date) }, "leagues"))));
// The today-pool is every football lane, Leagues included (2026-10-12). Leagues was held out
// while its launch batch landed, so the batch could not displace the day's transfer or World Cup
// lead. That reason is long gone, and leaving it out had /start/ calling a 7 October transfer
// rumour "today's story" while a 12 October Leagues story was live and leading the homepage.
// The lead is now what the homepage leads with: the newest entry across the three desks, no gate
// applied, the same as before (G1 noindex is a search decision, not a reader one). The sort is
// stable and the lanes go in transfer, World Cup, Leagues order, so on a tie the older order
// still wins. Additive for the app: the objects and fields are the ones leagues.json already
// carries, and TodayFeed decodes any DayEntry as lead or wrap.
const daily = [...transferTagged, ...worldCupTagged, ...leaguesTagged].sort(byDateDesc);

const newestOf = (days) => (days.length ? days[0].date : null);

// Per-sport feeds (v3): each new sport's Question Desk lane in the same { schema, lastUpdated,
// days } envelope as the football lanes, entries tagged with sport + section + url, newest-first.
// Empty today; the desks open one entry at a time. Each carries its OWN lastUpdated (its newest
// entry, or null while empty) — this overrides the football lastUpdated when spread into `feeds`.
// The app fetches only the active sport's file, which protects the cold-launch budget. Football
// is not a per-sport file: its shelves stay today/transfer/worldcup/leagues, unchanged.
const sportFeeds = {};
for (const sport of SPORTS) {
  if (sport.key === "football") continue;
  const laneKey = sport.lanes[0];
  // CONTRACT: `section` is the FEED KEY, matching football's convention (transfer/worldcup/leagues
  // are simultaneously the lane AND the .json file name). The app routes push payloads by
  // section -> <section>.json (SportRouting.lookup / TodayView.resolve), so for new sports this
  // must be the SPORT key (nfl.json exists, questions.json does not). The lane key stays in the URL.
  // Already newest-first out of day-data.mjs; .map returns a new array, so the shared one is
  // never touched.
  const days = (SPORT_RAW[sport.key] || [])
    .map((d) => withStoryLinks(withAppArt({ ...feedFields(d), section: sport.key, sport: sport.key, url: `${SITE}/${sport.urlBase}/${laneKey}/${entrySeg(d)}/` })));
  sportFeeds[sport.key] = { days, lastUpdated: newestOf(days) };
}

// lastUpdated is sold to the app as the polling signal, so it must move whenever ANY lane ships —
// deriving it from the today-pool alone left leagues.json reporting stale on a leagues-only
// publish day (2026-08-12 review). Envelope default = newest date across every lane; the three
// football lane feeds carry their own, same as the per-sport feeds already did. ISO dates, so
// string comparison is date comparison.
const lastUpdated = [
  newestOf(transferTagged),
  newestOf(worldCupTagged),
  newestOf(leaguesTagged),
  ...Object.values(sportFeeds).map((f) => f.lastUpdated),
].filter(Boolean).sort().at(-1) ?? null;

// The app contract for posters.json (iOS 1.5.x): every poster must decode with non-empty string
// slug, year, host, title, moment and stamp, and one bad entry throws away the whole array. The
// poster data renamed `host` to `city` on 2026-09-12, which emptied the Archive poster line in
// the app, so `host` is restored from `city` here and any entry still short is dropped loudly.
const APP_POSTER_KEYS = ["slug", "year", "host", "title", "moment", "stamp"];
const appPosters = posters
  .map((p) => ({ ...p, host: p.host ?? p.city }))
  .filter((p) => {
    const missing = APP_POSTER_KEYS.filter((k) => typeof p[k] !== "string" || p[k].trim() === "");
    if (missing.length) console.error(`[build-feed] poster ${p.slug ?? "(no slug)"} dropped from feed, missing: ${missing.join(", ")}`);
    return missing.length === 0;
  });
if (posters.length > 0 && appPosters.length === 0) {
  throw new Error("[build-feed] no poster survives the app contract; posters.json would empty the app's Archive line");
}

const feeds = {
  today: { lead: daily[0] ?? null, wrap: daily.slice(1, 5) },
  transfer: { days: transferTagged, lastUpdated: newestOf(transferTagged) },
  worldcup: { days: worldCupTagged, lastUpdated: newestOf(worldCupTagged) },
  leagues: { days: leaguesTagged, lastUpdated: newestOf(leaguesTagged) },
  ...sportFeeds,
  posters: { posters: appPosters },
  archive: {
    legends,
    giantKillers: { intro: giantKillersIntro, outro: giantKillersOutro, upsets },
    // `url` (2026-09-11, additive): the essay's own page, https://thearchv.ca/reads/<slug>/, from
    // the same readPath() the /reads/ generator and the front page use, so the link and the page
    // cannot disagree. The app's LongRead decodes it as optional (thearchv-app 21a24fd) and shares
    // it instead of the homepage; older builds ignore the key. The body passes through UNCHANGED:
    // since the Dispatch copies it may carry light markdown, and the app renders that itself.
    // `body` is always clean plain paragraphs, so app builds that render it as plain Text never
    // print ** or [text](url). `bodyMarkdown` rides alongside only when the body carries markdown
    // (the Dispatch copies, 2026-09-11); builds from 1.5.4 prefer it. Plain essays are unchanged.
    // `sport` (2026-10-28, additive): one of the feed's sport keys, or "multi" for an issue that
    // covers every sport, so the app can show the Dispatch on each sport tab
    // (scripts/shared/longread-sport.mjs). Old app builds ignore the key.
    longReads: longReads.map(({ photo, ...r }) => {
      const plain = longreadParagraphs(r.body).join("\n\n");
      // A long read's own photograph (3 Dec 2026) leaves as the same seven flat photo fields a day
      // entry's does; the object never reaches the feed.
      const out = { ...r, body: plain, url: `${SITE}${readPath(r.title)}`, ...(photo && photo.src ? entryPhotoFields(photo) : {}) };
      const sport = longReadSport(r);
      if (sport) out.sport = sport;
      else delete out.sport;
      if (plain !== r.body) out.bodyMarkdown = r.body;
      return out;
    }),
  },
};

/* ---------- write feed files + manifest ---------- */
mkdirSync(OUT, { recursive: true });
const shortHash = (s) => createHash("sha256").update(s).digest("hex").slice(0, 12);

const manifestFeeds = [];
let combined = "";
for (const [name, payload] of Object.entries(feeds)) {
  // Flat shape: { schema, lastUpdated, ...payload } so the app reads one predictable envelope per feed.
  const json = JSON.stringify({ schema: SCHEMA, lastUpdated, ...payload }, null, 2);
  const file = join(OUT, `${name}.json`);
  writeFileSync(file, json);
  combined += json;
  manifestFeeds.push({ name, path: `/feed/${name}.json`, bytes: statSync(file).size, hash: shortHash(json) });
}

// v3: the sport registry, INTENDED to make the app's chip row feed-driven the way its shelves
// already are. NOT YET TRUE on the consumer side (verified 2026-08-12): SportFilter.swift
// hardcodes the sport enum, feed filenames and display order, Models.swift's DayEntry has no
// `sport` property, and nothing in the app fetches index.json. Until that app work lands, adding
// a sport here does NOT surface it in the app — the Xcode project needs its own change.
// One row per sport in display order; `feed` is the file the app fetches when that sport is the
// active filter (football uses today.json, the existing lead pool); `hasEntries` lets the app
// keep an empty new sport out of the "All" view while still showing its chip.
const sportsManifest = SPORTS.map((s) => ({
  key: s.key,
  label: s.label,
  shortLabel: s.shortLabel,
  urlBase: s.urlBase,
  order: s.order,
  feed: s.key === "football" ? "/feed/today.json" : `/feed/${s.key}.json`,
  hasEntries: s.key === "football" ? daily.length > 0 : (sportFeeds[s.key]?.days.length ?? 0) > 0,
}));

const manifest = {
  schema: SCHEMA,
  generatedAt: new Date().toISOString(),
  lastUpdated,
  buildHash: shortHash(combined),
  feeds: manifestFeeds,
  sports: sportsManifest,
};
writeFileSync(join(OUT, "index.json"), JSON.stringify(manifest, null, 2));

console.log(
  `[build-feed] ${manifestFeeds.length} feeds → ${OUT}  (lastUpdated ${lastUpdated}, build ${manifest.buildHash})`
);

/* ---------- app poster images ----------
   The app builds each image URL as https://thearchv.ca/posters/<slug>.webp, but the artwork lives
   at the poster's `image` path. Write a webp at the path the app asks for. Never fails the build. */
{
  let sharp = null;
  try {
    sharp = (await import("sharp")).default;
  } catch (err) {
    console.warn(`[build-feed] sharp unavailable, app poster webps skipped: ${err.message}`);
  }
  if (sharp) {
    const posterOut = join(DIST, "posters");
    mkdirSync(posterOut, { recursive: true });
    let written = 0;
    for (const p of appPosters) {
      const src = p.image ? join(ROOT, "public", p.image) : null;
      if (!src || !existsSync(src)) {
        console.warn(`[build-feed] poster ${p.slug}: source image missing (${p.image ?? "no image"}), webp skipped`);
        continue;
      }
      try {
        await sharp(src).resize({ width: 1000, withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(posterOut, `${p.slug}.webp`));
        written++;
      } catch (err) {
        console.warn(`[build-feed] poster ${p.slug}: webp failed (${err.message})`);
      }
    }
    console.log(`[build-feed] app poster webps → ${posterOut} (${written}/${appPosters.length})`);
  }
}

/* ---------- storefront feed (merch items, additive-only, standalone file) ----------
   Sourced from scripts/storefront-items.json (NOT src/data/*.ts — that dir is engine-owned
   and committed by the daily desk job; this is hand-curated shop merch, a different lifecycle).
   Deliberately NOT folded into the `feeds` loop above so the existing feed files and
   index.json manifest/buildHash stay byte-identical to before this feed existed. */
// Every purchase link in every feed is our own shop, https://shop.thearchv.ca (founder, 3 Dec 2026:
// "Remove Etsy"). Checked against both app builds on 2026-11-25 (Models.swift / AppConfig.swift at
// v1.6.2 and at v1.6.3): StorefrontFeed decodes shopUrl as a plain URL in both, so any https URL
// decodes. 1.6.3 trusts shop.thearchv.ca purchase links. 1.6.2 trusts etsy.com only: its Buy Here
// falls back to its own built-in link and its storefront drops every item whose link is off Etsy,
// so the shelf is simply not drawn there. Nothing crashes either way.
const STOREFRONT_SHOP_URL = "https://shop.thearchv.ca";
const storefrontItemsRaw = JSON.parse(
  readFileSync(join(ROOT, "scripts", "storefront-items.json"), "utf8")
);
// Hand-curated (not desk-committed like src/data/*.ts), so a bad manual edit here should not
// fail the whole build — validate each item's required string fields and skip anything broken,
// logging which one and why so it gets fixed instead of silently disappearing.
const REQUIRED_STRING_FIELDS = ["id", "name", "price", "image", "url"];
const storefrontItems = storefrontItemsRaw
  .filter((item, i) => {
    if (typeof item !== "object" || item === null) {
      console.error(`[build-feed] storefront item ${i} is not an object, skipping.`);
      return false;
    }
    const missing = REQUIRED_STRING_FIELDS.filter(
      (field) => typeof item[field] !== "string" || item[field].trim() === ""
    );
    if (missing.length > 0) {
      console.error(
        `[build-feed] storefront item ${i} (id: ${item.id ?? "unknown"}) missing/invalid field(s) ${missing.join(", ")}, skipping.`
      );
      return false;
    }
    return true;
  })
  .map((item) => ({
    id: item.id,
    name: item.name,
    price: item.price,
    image: `${SITE}/shop/${item.image.replace(/\.[^.]+$/, "")}.webp`,
    url: item.url,
  }));
const storefront = {
  schema: SCHEMA,
  lastUpdated,
  shopUrl: STOREFRONT_SHOP_URL,
  items: storefrontItems,
};
writeFileSync(join(OUT, "storefront.json"), JSON.stringify(storefront, null, 2));
console.log(`[build-feed] storefront feed → ${OUT}/storefront.json (${storefrontItems.length} items)`);

/* ---------- home covers feed (archv-home-covers/1, 2026-10-28, standalone file) ----------
   The four tiles the front page shows, for the app's Home. Since 2026-11-25 they are the seasonal
   shop products in scripts/data/seasonal-tiles.json (the tiles carrying a `home` order), the same
   field src/render/home.ts renders the homepage's four from, so the site and the app rotate
   together from one edit and a deploy, with no app build; the feed's title and lede are that
   file's too. Outside the `feeds` loop, like storefront, so index.json and its buildHash do not
   move. `url` is the product page on https://shop.thearchv.ca, and so is `shopUrl` since 3 Dec 2026.
   1.6.3 opens them, though it still draws its own built-in label on the shopUrl link until the next
   app build renames it; 1.6.2's trust filter drops all four items and Home draws no covers section
   at all (no crash, no empty shelf). width and height are read from each webp's own header: a home tile that is not
   900x675 fails the build, and one whose image is missing under public/ is skipped with a log line. */
const HOME_COVERS_SCHEMA = "archv-home-covers/1";
const HOME_COVERS_MAX = 4;
const HOME_COVER_SIZE = { width: 900, height: 675 };

// Width and height from a WebP header (lossy VP8, lossless VP8L or extended VP8X), or null.
function webpSize(buf) {
  if (buf.length < 30 || buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8 ") {
    if (buf[23] !== 0x9d || buf[24] !== 0x01 || buf[25] !== 0x2a) return null;
    return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === "VP8L") {
    if (buf[20] !== 0x2f) return null;
    const bits = buf.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8X") return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 };
  return null;
}

const seasonal = JSON.parse(readFileSync(join(ROOT, "scripts", "data", "seasonal-tiles.json"), "utf8"));
const homeCoverItems = [];
for (const t of seasonal.tiles.filter((t) => Number.isInteger(t.home)).sort((a, b) => a.home - b.home).slice(0, HOME_COVERS_MAX)) {
  const src = join(ROOT, "public", t.image);
  if (!existsSync(src)) {
    console.warn(`[build-feed] home cover ${t.handle} (${t.name}): image missing at public${t.image}, skipped`);
    continue;
  }
  const size = webpSize(readFileSync(src));
  if (!size || size.width !== HOME_COVER_SIZE.width || size.height !== HOME_COVER_SIZE.height) {
    throw new Error(
      `[build-feed] home cover ${t.handle} (${t.name}): ${t.image} is ${size ? `${size.width}x${size.height}` : "not a readable webp"}, expected ${HOME_COVER_SIZE.width}x${HOME_COVER_SIZE.height}`
    );
  }
  homeCoverItems.push({
    id: t.handle,
    label: t.name,
    alt: t.alt,
    image: `${SITE}${t.image}`,
    width: size.width,
    height: size.height,
    url: `${STOREFRONT_SHOP_URL}/products/${t.handle}`,
  });
}
const homeCovers = {
  schema: HOME_COVERS_SCHEMA,
  lastUpdated,
  shopUrl: STOREFRONT_SHOP_URL,
  title: seasonal.title,
  lede: seasonal.lede,
  items: homeCoverItems,
};
writeFileSync(join(OUT, "home-covers.json"), JSON.stringify(homeCovers, null, 2));
console.log(`[build-feed] home covers feed → ${OUT}/home-covers.json (${homeCoverItems.length} items)`);

/* ---------- team colours (archv-team-colours/1, published 2026-10-28) ----------
   scripts/data/team-colours.json copied to /feed/team-colours.json byte for byte, so the app's
   lineups pitch has the same shirt-colour fallback the /scores/ client embeds. It is API-Football's
   own hex colours and nothing else (no crest, kit or image), which is why it is fit to publish.
   Refreshing it stays `npm run team-colours`, a network read, never part of the build. */
{
  const raw = readFileSync(join(ROOT, "scripts", "data", "team-colours.json"), "utf8");
  if (JSON.parse(raw).schema !== "archv-team-colours/1") throw new Error("[build-feed] team-colours.json is not archv-team-colours/1");
  writeFileSync(join(OUT, "team-colours.json"), raw);
  console.log(`[build-feed] team colours → ${OUT}/team-colours.json`);
}

/* ---------- videos (archv-videos/1, 2026-11-21, standalone file) ----------
   The channel's long-form videos and Shorts, for the app, in the front page's own order (the
   last seven days by views, then newest; see rankVideos() in scripts/videos/lib.mjs): the committed snapshot
   scripts/data/videos.json (written by scripts/fetch-videos.mjs, the only step that reads
   YouTube), through the same loadVideos() the front page renders from, so the site and the app
   list the same videos. `thumb` is a site-relative path on thearchv.ca (our own copy of the
   thumbnail, WebP, at thumbWidth x thumbHeight); `url` is the video on YouTube. No view counts
   (loadVideos() strips the snapshot's sort key).
   Outside the `feeds` loop, like storefront and home-covers, so index.json and its buildHash do
   not move. With no snapshot the file is still written, with two empty lists.
   Then dist/media/videos/ is swept against that list: vite copies all of public/ into dist, so
   the thumbnail of a video that has since been hidden, or belongs to a
   snapshot too old to show would otherwise still be served at its address. videos-hidden.json
   promises a hidden video's thumbnail is not on this site; this is where the build keeps it. */
{
  const v = loadVideos();
  const listed = new Set([...(v?.long ?? []), ...(v?.shorts ?? [])].map((x) => `${x.id}.webp`));
  const thumbDir = join(DIST, "media", "videos");
  if (existsSync(thumbDir)) {
    for (const f of readdirSync(thumbDir)) {
      if (listed.has(f)) continue;
      unlinkSync(join(thumbDir, f));
      console.log(`[build-feed] removed dist/media/videos/${f}: not in the video list`);
    }
  }
  const videosFeed = { schema: VIDEOS_SCHEMA, fetchedAt: v?.fetchedAt ?? null, long: v?.long ?? [], shorts: v?.shorts ?? [] };
  writeFileSync(join(OUT, "videos.json"), JSON.stringify(videosFeed, null, 2));
  console.log(`[build-feed] videos feed → ${OUT}/videos.json (${videosFeed.long.length} long-form, ${videosFeed.shorts.length} Shorts)`);
}
