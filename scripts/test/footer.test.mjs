// The footer (founder, 3 Dec 2026): About, RSS, X, LinkedIn, YouTube, Download app and Shop, and
// nothing else, on every page; the masthead menu lists the same seven in the same order. FOOTER_LINKS in scripts/shared/page-shell.mjs is the list; the two Vite pages carry hand
// copies, checked here, and any built page in dist/ is checked when a build is present.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const WANT = ["/about/", "/feed.xml", "https://x.com/thearchvfc", "https://www.linkedin.com/company/thearchvfc/", "https://www.youtube.com/@thearchvca", "https://apps.apple.com/app/id6786508653", "https://shop.thearchv.ca"];
const GONE = [/No gambling ads/i, /no betting ads/i, /trade marks of their owners/i, /independent football-history publication/i, /original stylised artwork/i, /All original artwork and writing/i, /© 2026 The ARCHV/];

function footerHrefs(html, where) {
  const m = html.match(/<footer class="footer">([\s\S]*?)<\/footer>/);
  assert.ok(m, `${where}: no footer`);
  return [...m[1].matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((x) => x[1]).filter((h) => h !== "#top" && h !== "/");
}

test("both Vite pages carry the seven footer links and none of the removed lines", () => {
  for (const file of ["index.html", join("football", "index.html")]) {
    const html = readFileSync(join(ROOT, file), "utf8");
    assert.deepEqual(footerHrefs(html, file), WANT, file);
    for (const re of GONE) assert.ok(!re.test(html), `${file}: ${re}`);
  }
});

const DIST = join(ROOT, "dist");
test("every built page's footer is the seven links", { skip: !existsSync(join(DIST, "desk")) }, () => {
  const bad = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name === "index.html") {
        const html = readFileSync(p, "utf8");
        if (!html.includes('<footer class="footer">')) continue;
        const got = footerHrefs(html, p);
        if (JSON.stringify(got) !== JSON.stringify(WANT)) bad.push(`${p.slice(DIST.length)}: ${got.join(" ")}`);
        // The footer and the masthead only: an article may discuss betting ads in its own words.
        const chrome = (html.match(/<footer class="footer">[\s\S]*?<\/footer>/) || [""])[0] + (html.match(/<header class="masthead">[\s\S]*?<\/header>/) || [""])[0];
        for (const re of GONE) if (re.test(chrome)) bad.push(`${p.slice(DIST.length)}: ${re}`);
      }
    }
  };
  walk(DIST);
  assert.deepEqual(bad.slice(0, 20), []);
});

const panelHrefs = (html) => {
  const m = html.match(/<nav class="masthead__panel"[^>]*>([\s\S]*?)<\/nav>/);
  return m ? [...m[1].matchAll(/<a\b[^>]*href="([^"]+)"/g)].map((x) => x[1]) : null;
};
test("the masthead menu lists the footer's seven links in the same order", () => {
  for (const file of ["index.html", join("football", "index.html")]) {
    assert.deepEqual(panelHrefs(readFileSync(join(ROOT, file), "utf8")), WANT, file);
  }
});
