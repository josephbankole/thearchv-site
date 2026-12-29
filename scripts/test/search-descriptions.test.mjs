// 29 Dec 2026: the hand-written meta descriptions for desk entries and long reads.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { searchDescription } from "../shared/search-descriptions.mjs";
import { DESC_MAX } from "../shared/page-shell.mjs";

const table = { "/desk/transfer/2026-08-13/": { from: "A long standfirst.", description: "Short." } };

test("a short description applies only while its source sentence is unchanged", () => {
  const warned = [];
  const opts = { table, warn: (m) => warned.push(m) };
  assert.equal(searchDescription("/desk/transfer/2026-08-13/", "A long  standfirst.", opts), "Short.");
  assert.equal(searchDescription("/desk/transfer/2026-08-14/", "A long standfirst.", opts), null);
  assert.equal(warned.length, 0);
  assert.equal(searchDescription("/desk/transfer/2026-08-13/", "A corrected standfirst.", opts), null);
  assert.equal(warned.length, 1);
});

test("every row is a finished sentence of 155 characters or fewer", () => {
  const { byPath } = JSON.parse(readFileSync(new URL("../data/search-descriptions.json", import.meta.url), "utf8"));
  for (const [path, row] of Object.entries(byPath)) {
    assert.match(path, /^\/.+\/$/);
    assert.ok(row.from && row.description.length <= DESC_MAX && /[.!?]$/.test(row.description), path);
  }
});
