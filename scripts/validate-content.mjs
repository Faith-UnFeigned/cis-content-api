import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { addHymnCounts, createCatalogIndex } from "./catalog-index.mjs";

const contentRoot = path.resolve("public");
const errors = [];
let jsonCount = 0;
let catalogIndexSeen = false;

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(filePath);
    } else if (entry.name.endsWith(".json")) {
      await validateJson(filePath);
    }
  }
}

async function validateJson(filePath) {
  const relativePath = path.relative(contentRoot, filePath).split(path.sep).join("/");
  let value;
  try {
    value = JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    errors.push(`${relativePath}: invalid JSON (${error.message})`);
    return;
  }

  jsonCount += 1;
  if (relativePath === "index.json") {
    catalogIndexSeen = true;
    try {
      const catalogs = createCatalogIndex(value);
      const expected = await addHymnCounts(catalogs, contentRoot);
      expected.forEach(({ key, count }, index) => {
        if (value[index].count !== count) {
          errors.push(`index.json: ${key}.count should be ${count}`);
        }
      });
    } catch (error) {
      errors.push(`index.json: ${error.message}`);
    }
    return;
  }
  if (relativePath.endsWith("/index.json")) {
    if (!Array.isArray(value)) {
      errors.push(`${relativePath}: catalog index must be a JSON array`);
      return;
    }
    const seenNumbers = new Set();
    value.forEach((hymn, index) => {
      const where = `${relativePath}[${index}]`;
      if (!hymn || typeof hymn !== "object" || Array.isArray(hymn)) {
        errors.push(`${where}: expected an object`);
        return;
      }
      if (typeof hymn.index !== "string" || !hymn.index) errors.push(`${where}.index: expected a non-empty string`);
      if (!Number.isSafeInteger(hymn.number) || hymn.number < 1) errors.push(`${where}.number: expected a positive integer`);
      else if (seenNumbers.has(hymn.number)) errors.push(`${where}.number: duplicate hymn number`);
      else seenNumbers.add(hymn.number);
      if (typeof hymn.title !== "string") errors.push(`${where}.title: expected a string`);
    });
    return;
  }
  if (!relativePath.endsWith("/videos.json")) return;
  if (!Array.isArray(value)) {
    errors.push(`${relativePath}: video content must be a JSON array`);
    return;
  }

  const seenIds = new Set();
  value.forEach((video, index) => {
    const where = `${relativePath}[${index}]`;
    if (!video || typeof video !== "object" || Array.isArray(video)) {
      errors.push(`${where}: expected an object`);
      return;
    }

    if (typeof video.youtubeId !== "string" || !/^[A-Za-z0-9_-]{11}$/.test(video.youtubeId)) {
      errors.push(`${where}.youtubeId: expected an 11-character YouTube video ID`);
    } else if (seenIds.has(video.youtubeId)) {
      errors.push(`${where}.youtubeId: duplicate video ID`);
    } else {
      seenIds.add(video.youtubeId);
    }

    if (typeof video.url !== "string") {
      errors.push(`${where}.url: expected a YouTube URL`);
    } else {
      try {
        const url = new URL(video.url);
        const urlId = url.hostname === "youtu.be"
          ? url.pathname.slice(1)
          : url.hostname === "www.youtube.com" || url.hostname === "youtube.com"
            ? url.searchParams.get("v")
            : null;
        if (url.protocol !== "https:" || urlId !== video.youtubeId) {
          errors.push(`${where}.url: expected an HTTPS YouTube URL matching youtubeId`);
        }
      } catch {
        errors.push(`${where}.url: invalid URL`);
      }
    }

    if (video.title !== undefined && typeof video.title !== "string") {
      errors.push(`${where}.title: expected a string when provided`);
    }
  });
}

try {
  await walk(contentRoot);
} catch (error) {
  console.error(`Could not read public content: ${error.message}`);
  process.exit(1);
}

if (!catalogIndexSeen) errors.push("index.json: missing catalog index");

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`Validated ${jsonCount} JSON file(s).`);
