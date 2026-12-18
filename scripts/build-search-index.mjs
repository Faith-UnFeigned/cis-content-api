import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { exactTitleKey, lyricLines, shardName, tokenize } from "../src/search-text.js";

const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

// Each posting is a catalog/number pair. Each shard is ordered deterministically.
export async function buildSearchIndex(root, { check = false } = {}) {
  const catalogs = await readJson(path.join(root, "index.json"));
  const shards = Array.from({ length: 256 }, () => new Map());
  for (const { key } of [...catalogs].sort((a, b) => compare(a.key, b.key))) {
    if (!/^[a-z0-9-]+$/.test(key)) throw new Error(`Invalid catalog key: ${key}`);
    const index = await readJson(path.join(root, key, "index.json"));
    const numbers = index.map(({ number }) => number).sort((a, b) => a - b);
    if (new Set(numbers).size !== numbers.length) throw new Error(`Duplicate hymn number in ${key}`);
    for (const number of numbers) {
      if (!Number.isSafeInteger(number) || number < 1) throw new Error(`Invalid hymn number in ${key}`);
      const hymn = await readJson(path.join(root, key, String(number), "content.json"));
      const titleWords = new Set(tokenize(hymn.title));
      const words = new Set(tokenize([number, hymn.title, ...lyricLines(hymn)].join(" ")));
      const id = `${key}/${number}`;
      const add = (word, titleMatch) => {
        const shard = shards[parseInt(shardName(word), 16)];
        if (!shard.has(word)) shard.set(word, []);
        shard.get(word).push([id, titleMatch]);
      };
      for (const word of words) add(word, titleWords.has(word) ? 1 : 0);
      if (titleWords.size) add(exactTitleKey(hymn.title), 1);
    }
  }

  const directory = path.join(root, "search-index");
  if (!check) await mkdir(directory, { recursive: true });
  const stale = [];
  for (let i = 0; i < shards.length; i++) {
    const name = `${i.toString(16).padStart(2, "0")}.json`;
    const entries = [...shards[i]].sort(([a], [b]) => compare(a, b));
    const content = JSON.stringify(Object.fromEntries(entries)) + "\n";
    const file = path.join(directory, name);
    if (check) {
      let existing;
      try { existing = await readFile(file, "utf8"); }
      catch (error) { if (error.code !== "ENOENT") throw error; }
      if (existing !== content) stale.push(name);
    } else {
      await writeFile(file, content);
    }
  }
  if (check) {
    let files = [];
    try { files = await readdir(directory); }
    catch (error) { if (error.code !== "ENOENT") throw error; }
    const extra = files.filter((name) => !/^[0-9a-f]{2}\.json$/.test(name));
    if (stale.length || extra.length) {
      throw new Error(`Search index is out of date. Run npm run build:search. Changed shards: ${stale.length}; unexpected files: ${extra.join(", ")}`);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  await buildSearchIndex(path.resolve("public"), { check: process.argv.includes("--check") });
  console.log(process.argv.includes("--check") ? "Search index is current." : "Built 256 search index shards.");
}
