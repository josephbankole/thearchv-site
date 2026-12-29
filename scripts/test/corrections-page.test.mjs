/* /about/#log shows the newest rows, /about/corrections/ holds every one: no row may be lost. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { correctionsRows, correctionItem } from "../shared/corrections-log.mjs";

test("the full corrections log carries every row, and /about/#log the newest 25", async () => {
  const out = mkdtempSync(join(tmpdir(), "about-"));
  try {
    execFileSync(process.execPath, [fileURLToPath(new URL("../build-about-page.mjs", import.meta.url))], { env: { ...process.env, CONTENT_OUT: out }, stdio: "pipe" });
    const about = readFileSync(join(out, "about", "index.html"), "utf8");
    const full = readFileSync(join(out, "about", "corrections", "index.html"), "utf8");
    const { rows } = await correctionsRows();
    const count = (html) => (html.match(/<p class="meta">/g) || []).length;
    assert.equal(count(full), rows.length);
    assert.equal(count(about), Math.min(rows.length, 25));
    for (const r of rows) assert.ok(full.includes(correctionItem(r, "          ")), `${r.at} ${r.path}`);
    assert.match(about, /<h3 id="log">/);
    assert.match(about, /href="\/about\/corrections\/"/);
    for (const [, id] of full.matchAll(/<a href="#([a-z]+-\d{4})">/g)) assert.ok(full.includes(`<h2 id="${id}">`), id);
    assert.match(readFileSync(join(out, "sitemap.xml"), "utf8"), /<loc>https:\/\/thearchv\.ca\/about\/corrections\/<\/loc>/);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
