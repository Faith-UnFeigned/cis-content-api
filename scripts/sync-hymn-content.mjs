import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { buildSearchIndex } from "./build-search-index.mjs";
import { addHymnCounts, createCatalogIndex, createSourceMap } from "./catalog-index.mjs";

const sourceRoot = path.resolve(process.env.HYMNALS_SOURCE_DIR ?? "../cis-hymnals/v2");
const outputRoot = path.resolve("public");
const languages = JSON.parse(await readFile(path.join(sourceRoot, "config.json"), "utf8"));
const catalogIndex = createCatalogIndex(languages);
const sources = createSourceMap(languages);
const dispatchFiles = process.env.CHANGED_SOURCE_FILES_JSON
  ? JSON.parse(process.env.CHANGED_SOURCE_FILES_JSON).map((file) => file.replace(/^v2\//, "").normalize("NFC"))
  : null;
const requested = process.env.SYNC_CATALOGS
  ? process.env.SYNC_CATALOGS.split(",").map((key) => key.trim()).filter(Boolean)
  : null;
const allKeys = new Set(languages.map(({ key }) => key));
let selectedKeys;
if (requested?.includes("all") || dispatchFiles?.includes("config.json")) selectedKeys = allKeys;
else if (requested) selectedKeys = new Set(requested);
else if (dispatchFiles) selectedKeys = new Set([...sources].filter(([, file]) => dispatchFiles.includes(file)).map(([key]) => key));
else selectedKeys = allKeys;
for (const key of selectedKeys) if (!allKeys.has(key)) throw new Error(`Unknown catalog key: ${key}`);
if (!selectedKeys.size) { console.log("No catalog changes to sync."); process.exit(0); }

const expected = new Map();
let generated = 0;

for (const language of languages) {
  if (!selectedKeys.has(language.key)) continue;
  const file = sources.get(language.key);
  const hymns = new Map();
  const rows = JSON.parse(await readFile(path.join(sourceRoot, file), "utf8"));
  if (!Array.isArray(rows)) throw new Error(`${file} must contain a JSON array`);
  for (const [index, hymn] of rows.entries()) {
    if (!hymn || !Number.isSafeInteger(hymn.number) || hymn.number < 1) {
      throw new Error(`${file}[${index}] must have a positive integer number`);
    }
    if (hymns.has(hymn.number)) throw new Error(`Duplicate ${language.key} hymn ${hymn.number}`);
    hymns.set(hymn.number, hymn);
  }
  expected.set(language.key, new Set([...hymns.keys()].map(String)));
  const index = [...hymns.values()].map(({ index, number, title }) => ({ index, number, title }));
  const languageDirectory = path.join(outputRoot, language.key);
  await mkdir(languageDirectory, { recursive: true });
  await writeFile(path.join(languageDirectory, "index.json"), `${JSON.stringify(index, null, 2)}\n`);

  for (const hymn of hymns.values()) {
    const dir = path.join(outputRoot, language.key, String(hymn.number));
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, "content.json"), `${JSON.stringify(hymn, null, 2)}\n`);
    generated++;
  }
}

// Remove stale generated content files while preserving videos.json and other files.
async function removeStale(directory, languageKey, depth = 0) {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch (error) { if (error.code === "ENOENT") return; throw error; }
  for (const entry of entries) {
    const item = path.join(directory, entry.name);
    if (depth === 0 && entry.isDirectory() && expected.has(entry.name)) {
      await removeStale(item, entry.name, 1);
    } else if (depth === 1 && entry.isDirectory() && /^\d+$/.test(entry.name)) {
      if (!expected.get(languageKey).has(entry.name)) {
        await rm(path.join(item, "content.json"), { force: true });
      }
    } else if (depth === 1 && entry.name === "content.json" && /^\d+$/.test(path.basename(directory))) {
      // This is a content file directly under a numeric hymn directory.
      const hymnNumber = path.basename(directory);
      if (!expected.get(languageKey)?.has(hymnNumber)) await rm(item, { force: true });
    }
  }
}
await removeStale(outputRoot, "");
const catalogIndexWithCounts = await addHymnCounts(catalogIndex, outputRoot);
await writeFile(path.join(outputRoot, "index.json"), `${JSON.stringify(catalogIndexWithCounts, null, 2)}\n`);
await buildSearchIndex(outputRoot);
console.log(`Generated ${generated} hymn files and ${selectedKeys.size} catalog index(es): ${[...selectedKeys].join(", ")}.`);
