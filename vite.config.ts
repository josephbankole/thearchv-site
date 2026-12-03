import { defineConfig, type Plugin } from 'vite';
import { renderLead, renderBrief, renderReads, renderCovers, renderFront } from './src/render/home';
// The Wire's own loaders, shared with /wire/ and the sport strips (scripts/wire/). loadDaily()
// reads scripts/data/daily/wire.json and works out the edition date in the Wire's time zone
// (WIRE_TODAY and WIRE_DATA_DIR pin both for a test build, as on /wire/).
import { renderHomeWire } from './scripts/wire/lib/home.mjs';
import { loadDaily } from './scripts/wire/lib/content.mjs';
// The video block: the committed snapshot of the YouTube channel's newest videos, rendered at
// build time (scripts/videos/lib.mjs). The build never touches the network.
import { renderHomeVideos, loadVideos } from './scripts/videos/lib.mjs';
import { marginArt } from './scripts/shared/margin-art.mjs';
import { sportTiles } from './scripts/shared/page-shell.mjs';

/* Server-render the front page at build time (phase 2A).

   index.html carries a marker comment per block; this plugin swaps each one for real markup
   built from src/data/*.ts — the same files scripts/build-feed.mjs reads, so the page and the
   feed can never disagree about what was filed. transformIndexHtml runs in dev as well as in
   build, so `npm run dev` shows the same page that ships.

   The reason this is a plugin rather than a post-build rewrite of dist/index.html: a rewrite
   would leave `npm run dev` showing empty rails, which is exactly the state that let the old
   JS-only rails ship broken for readers without JS. One code path, both modes.

   Markers are HTML comments, so an unreplaced one degrades to nothing visible rather than to
   literal text on the page. No injected block may contain a <script>: index.html carries
   exactly one inline bootstrap and scripts/check-csp-hash.mjs asserts that count. */
function archvHome(): Plugin {
  return {
    name: 'archv-home-ssr',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const wire = () => {
          const { wire: w, today } = loadDaily();
          return renderHomeWire(w, today);
        };
        // Two pages since 3 Dec 2026 (founder): "/" is the landing page across every sport and
        // /football/ holds the old front page's football half. Each page has its own marker set,
        // and a marker that page should carry and does not is still a thrown error.
        const football = /(^|\/)football\/index\.html$/.test(ctx.path);
        const blocks: Record<string, () => string> = football
          ? {
              '<!--archv:margin-art-->': () => marginArt('football'),
              '<!--archv:lead-->': () => renderLead(2),
              '<!--archv:brief-->': renderBrief,
            }
          : {
              '<!--archv:margin-art-->': () => marginArt('football'),
              '<!--archv:sports-->': sportTiles,
              '<!--archv:front-->': renderFront,
              // The whole <section>, or '' when there is no snapshot or nothing in it.
              '<!--archv:videos-->': () => renderHomeVideos(loadVideos()),
              '<!--archv:reads-->': renderReads,
              '<!--archv:covers-->': renderCovers,
              // The whole <section>, or '' when there is no edition from the last 7 days.
              '<!--archv:wire-->': wire,
            };
        let out = html;
        for (const [marker, render] of Object.entries(blocks)) {
          if (!out.includes(marker)) {
            // A silently missing block is the failure mode this whole pass exists to remove.
            throw new Error(`[archv-home-ssr] ${ctx.path} is missing the marker ${marker}`);
          }
          out = out.split(marker).join(render());
        }
        const left = out.match(/<!--archv:[a-z-]+-->/);
        if (left) throw new Error(`[archv-home-ssr] ${ctx.path} carries ${left[0]}, which this page does not render`);
        return out;
      },
    },
  };
}

// Custom domain (thearchv.ca) is served from the site root, so base = '/'.
// public/CNAME pins the domain on GitHub Pages.
export default defineConfig({
  base: '/',
  plugins: [archvHome()],
  build: {
    target: 'es2020',
    cssMinify: true,
    sourcemap: false,
    rollupOptions: {
      // The landing page and the football page (3 Dec 2026), one bundle between them.
      input: { main: 'index.html', football: 'football/index.html' },
      output: {
        // Keep GSAP in its own chunk so first paint never waits on the motion layer. `three`
        // used to sit alongside it; the WebGL hero went with the front-page rebuild, so naming
        // it here would declare a chunk for a module no longer in the graph.
        manualChunks: {
          gsap: ['gsap'],
        },
      },
    },
  },
});
