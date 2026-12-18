import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import worker from "../src/worker.js";
import { buildSearchIndex } from "../scripts/build-search-index.mjs";
import { tokenize } from "../src/search-text.js";

async function fixture(t) {
  const root = await mkdtemp(path.join(tmpdir(), "cis-search-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const put = async (file, value) => {
    const target = path.join(root, file);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, JSON.stringify(value));
  };
  await put("index.json", [
    { key: "english", language: "English" },
    { key: "sdah", language: "English" },
    { key: "shona", language: "Shona" },
  ]);
  const hymns = [
    ["english", { index: "001", number: 1, title: "Morning Light", lyrics: [
      { type: "verse", lines: ["Jesus calls the weary"] },
      { type: "refrain", lines: ["Peace forever"] },
    ] }],
    ["sdah", { index: "002", number: 2, title: "Praise", lyrics: [
      { type: "verse", lines: ["Jesus brings peace"] },
    ] }],
    ["shona", { index: "003", number: 3, title: "Café", lyrics: [
      { type: "verse", lines: ["Jesus calls"] },
    ] }],
  ];
  for (const [key, hymn] of hymns) {
    await put(`${key}/index.json`, [{ number: hymn.number }]);
    await put(`${key}/${hymn.number}/content.json`, hymn);
  }
  await buildSearchIndex(root);
  const env = { ASSETS: { async fetch(request) {
    try {
      const file = path.join(root, new URL(request.url).pathname);
      return new Response(await readFile(file), { headers: { "Content-Type": "application/json" } });
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      return new Response(null, { status: 404 });
    }
  } } };
  const request = (query, method = "GET") => worker.fetch(
    new Request(`https://example.test/search?${new URLSearchParams(query)}`, { method }), env,
  );
  return { root, put, request, hymns };
}

test("search matches titles, numbers, verses and refrains", async (t) => {
  const { request } = await fixture(t);
  for (const [q, matchedIn, number] of [
    ["Morning", "title", 1], ["001", "number", 1], ["weary", "lyrics", 1],
    ["forever", "lyrics", 1], ["weary forever", "lyrics", 1],
  ]) {
    const response = await request({ q });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.count, 1);
    assert.equal(result.hymns[0].matchedIn, matchedIn);
    assert.equal(result.hymns[0].number, number);
  }
  const result = await (await request({ q: "forever" })).json();
  assert.equal(result.hymns[0].excerpt, "Peace forever");
});

test("filters intersect and pagination is stable", async (t) => {
  const { request } = await fixture(t);
  const filtered = await (await request({ q: "jesus", catalog: "english,sdah", language: "ENGLISH" })).json();
  assert.equal(filtered.count, 2);
  assert.deepEqual(filtered.hymns.map(({ catalog }) => catalog), ["english", "sdah"]);
  const page = await (await request({ q: "jesus", limit: "1", offset: "1" })).json();
  assert.equal(page.count, 3);
  assert.deepEqual(page.hymns.map(({ catalog }) => catalog), ["sdah"]);
  const empty = await (await request({ q: "jesus", catalog: "english", language: "Shona" })).json();
  assert.equal(empty.count, 0);
});

test("Unicode, whole words, missing words and validation", async (t) => {
  const { request } = await fixture(t);
  assert.deepEqual(tokenize("CAFÉ 001"), tokenize("cafe\u0301 1"));
  assert.equal((await (await request({ q: "cafe\u0301" })).json()).count, 1);
  for (const q of ["Jesu", "constructor", "nothing matches"]) {
    assert.equal((await (await request({ q })).json()).count, 0);
  }
  for (const params of [
    {}, { q: " " }, { q: "!!!" }, { q: "Jesus", catalog: "missing" },
    { q: "Jesus", language: "missing" }, { q: "Jesus", limit: "21" },
    { q: "Jesus", limit: "0" }, { q: "Jesus", offset: "-1" },
  ]) assert.equal((await request(params)).status, 400);
  const head = await request({ q: "Jesus" }, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
});

test("rebuilding replaces changed and removed hymn postings", async (t) => {
  const { root, put, request, hymns } = await fixture(t);
  const hymn = hymns[0][1];
  await put("english/1/content.json", { ...hymn, title: "Sunrise", lyrics: [] });
  await put("sdah/index.json", []);
  await assert.rejects(buildSearchIndex(root, { check: true }), /out of date/);
  await buildSearchIndex(root);
  await buildSearchIndex(root, { check: true });
  assert.equal((await (await request({ q: "forever" })).json()).count, 0);
  assert.equal((await (await request({ q: "praise" })).json()).count, 0);
  assert.equal((await (await request({ q: "sunrise" })).json()).count, 1);
});

test("exact titles and other title matches precede lyric matches across pages", async (t) => {
  const { put, root, request } = await fixture(t);
  await put("english/index.json", [{ number: 1 }, { number: 5 }, { number: 6 }]);
  await put("english/5/content.json", {
    index: "005", number: 5, title: "Jesus Calls Today", lyrics: [],
  });
  await put("english/6/content.json", {
    index: "006", number: 6, title: "Morning Prayer",
    lyrics: [{ type: "verse", lines: ["Jesus calls us"] }],
  });
  await put("sdah/index.json", [{ number: 2 }, { number: 4 }]);
  await put("sdah/4/content.json", {
    index: "004", number: 4, title: "Jesus Calls!", lyrics: [],
  });
  await buildSearchIndex(root);
  const result = await (await request({ q: "jesus calls", limit: "2" })).json();
  assert.deepEqual(result.hymns.map(({ catalog, number }) => [catalog, number]), [
    ["sdah", 4], ["english", 5],
  ]);
  const next = await (await request({ q: "jesus calls", limit: "2", offset: "2" })).json();
  assert.deepEqual(next.hymns.map(({ catalog, number }) => [catalog, number]), [
    ["english", 1], ["english", 6],
  ]);
});
