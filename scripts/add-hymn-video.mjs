import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const defaultPublicRoot = fileURLToPath(new URL("../public/", import.meta.url));
const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;

export function extractYouTubeId(value) {
  if (typeof value !== "string") {
    throw new Error("YouTube URL must be a single URL without whitespace or control characters.");
  }
  const trimmed = value.trim();
  if (!trimmed || /[\u0000-\u0020\u007f]|\s/.test(trimmed)) {
    throw new Error("YouTube URL must be a single URL without whitespace or control characters.");
  }

  let url;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("Enter a valid YouTube watch or youtu.be URL.");
  }

  if (url.protocol !== "https:" || url.username || url.password || url.port) {
    throw new Error("YouTube URL must use HTTPS and must not include credentials or a port.");
  }

  let id;
  if (url.hostname === "youtu.be") {
    const segments = url.pathname.split("/").filter(Boolean);
    if (segments.length === 1) id = segments[0];
  } else if (url.hostname === "youtube.com" || url.hostname === "www.youtube.com") {
    const values = url.searchParams.getAll("v");
    if (url.pathname === "/watch" && values.length === 1) id = values[0];
  }

  if (!id || !videoIdPattern.test(id)) {
    throw new Error("Supported links are youtube.com/watch?v=VIDEO_ID and youtu.be/VIDEO_ID.");
  }
  return id;
}

async function readJson(filePath) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw new Error(`Could not read ${filePath}: ${error.message}`);
  }
}

export async function addHymnVideo({ publicRoot = defaultPublicRoot, catalog, number, url }) {
  const catalogKey = typeof catalog === "string" ? catalog.trim() : "";
  const catalogs = await readJson(path.join(publicRoot, "index.json"));
  if (!Array.isArray(catalogs) || !catalogKey || !catalogs.some((item) => item?.key === catalogKey)) {
    throw new Error(`Unknown catalog: ${catalogKey || catalog}`);
  }

  const numberText = typeof number === "number" ? String(number) : typeof number === "string" ? number.trim() : "";
  const numberValue = Number(numberText);
  if (!/^[1-9]\d*$/.test(numberText) || !Number.isSafeInteger(numberValue)) {
    throw new Error("Hymn number must be a positive integer without leading zeros.");
  }

  const catalogHymns = await readJson(path.join(publicRoot, catalogKey, "index.json"));
  const inCatalogIndex = Array.isArray(catalogHymns) && catalogHymns.some((item) => item?.number === numberValue);
  const hymnPath = path.join(publicRoot, catalogKey, numberText, "content.json");
  const hymn = await readJson(hymnPath);
  if (!inCatalogIndex || !hymn || hymn.number !== numberValue) {
    throw new Error(`Hymn ${catalogKey}/${numberText} does not exist in published content.`);
  }

  const submittedUrl = typeof url === "string" ? url.trim() : "";
  const youtubeId = extractYouTubeId(submittedUrl);
  const videosPath = path.join(publicRoot, catalogKey, numberText, "videos.json");
  const current = await readJson(videosPath);
  if (current !== null && !Array.isArray(current)) {
    throw new Error(`${catalogKey}/${numberText}/videos.json must contain a JSON array.`);
  }
  const videos = current ?? [];
  if (videos.some((video) => video?.youtubeId === youtubeId)) {
    throw new Error(`YouTube video ${youtubeId} is already listed for ${catalogKey}/${numberText}.`);
  }

  videos.push({ youtubeId, url: `https://youtu.be/${youtubeId}` });
  await mkdir(path.dirname(videosPath), { recursive: true });
  await writeFile(videosPath, `${JSON.stringify(videos, null, 2)}\n`);
  return { catalog: catalogKey, number: numberText, youtubeId, submittedUrl, videosPath };
}

function appendOutputs(values) {
  if (!process.env.GITHUB_OUTPUT) return;
  const lines = Object.entries(values).map(([key, value]) => {
    const text = String(value);
    if (/[\r\n]/.test(text)) throw new Error(`Invalid multiline output for ${key}.`);
    return `${key}=${text}`;
  });
  return appendFile(process.env.GITHUB_OUTPUT, `${lines.join("\n")}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = await addHymnVideo({
      publicRoot: process.env.PUBLIC_ROOT || defaultPublicRoot,
      catalog: process.env.VIDEO_CATALOG,
      number: process.env.HYMN_NUMBER,
      url: process.env.YOUTUBE_URL,
    });
    await appendOutputs({
      catalog: result.catalog,
      number: result.number,
      youtube_id: result.youtubeId,
      submitted_url: result.submittedUrl,
    });
    console.log(`Added ${result.youtubeId} to ${result.catalog}/${result.number}/videos.json`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
