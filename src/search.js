import { exactTitleKey, lyricLines, shardName, tokenize } from "./search-text.js";

const allowedParams = new Set(["q", "catalog", "language", "limit", "offset"]);
const normalizeLanguage = (value) => value.normalize("NFKC").trim().toLowerCase();

class QueryError extends Error {}

function integerParam(params, name, fallback, max = Number.MAX_SAFE_INTEGER) {
  if (!params.has(name)) return fallback;
  const raw = params.get(name);
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value > max ||
      (name === "limit" && value < 1)) {
    throw new QueryError(`Invalid ${name}.`);
  }
  return value;
}

function parseQuery(params) {
  for (const key of params.keys()) {
    if (!allowedParams.has(key) || params.getAll(key).length !== 1) {
      throw new QueryError(`Invalid or repeated parameter: ${key}.`);
    }
  }
  const query = (params.get("q") ?? "").trim();
  const words = [...new Set(tokenize(query))];
  if (!query || query.length > 256 || !words.length || words.length > 20) {
    throw new QueryError("Provide a search query of up to 256 characters and 20 distinct words.");
  }
  const catalogs = params.has("catalog") ? params.get("catalog").split(",").map((key) => key.trim()) : null;
  const language = params.has("language") ? normalizeLanguage(params.get("language")) : null;
  if (catalogs && (catalogs.some((key) => !key) || new Set(catalogs).size !== catalogs.length)) {
    throw new QueryError("Provide unique, comma-separated catalog keys.");
  }
  if (language === "") throw new QueryError("Provide a language name.");
  return {
    query, words, catalogs, language,
    limit: integerParam(params, "limit", 20, 20),
    offset: integerParam(params, "offset", 0),
  };
}

// Keep asset reads within the Worker's simultaneous connection limit.
async function mapConcurrent(items, fn) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(6, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  }));
  return results;
}

async function readAsset(env, base, pathname) {
  const response = await env.ASSETS.fetch(new Request(new URL(pathname, base)));
  if (!response.ok) throw new Error(`Could not read search asset ${pathname}`);
  return response.json();
}

function describeMatch(catalog, hymn, words) {
  const titleWords = new Set(tokenize(hymn.title));
  const lines = lyricLines(hymn);
  const lineWords = lines.map((line) => new Set(tokenize(line)));
  const lyricWords = new Set(lineWords.flatMap((words) => [...words]));
  const matchesAll = (set) => words.every((word) => set.has(word));
  let matchedIn;
  if (words.length === 1 && words[0] === String(hymn.number)) matchedIn = "number";
  else if (matchesAll(titleWords)) matchedIn = "title";
  else if (matchesAll(lyricWords)) matchedIn = "lyrics";
  else matchedIn = "mixed";

  let excerpt;
  let best = 0;
  for (let i = 0; i < lines.length; i++) {
    const score = words.filter((word) => lineWords[i].has(word)).length;
    if (score > best) { best = score; excerpt = lines[i]; }
  }
  return {
    catalog, index: hymn.index, number: hymn.number, title: hymn.title, matchedIn,
    ...(excerpt !== undefined ? { excerpt } : {}),
  };
}

export async function search(request, env, headers) {
  const respond = (body, status = 200) => {
    const response = Response.json(body, { status, headers });
    return request.method === "HEAD" ? new Response(null, { status, headers: response.headers }) : response;
  };
  try {
    const url = new URL(request.url);
    const { query, words, catalogs, language, limit, offset } = parseQuery(url.searchParams);
    const allCatalogs = await readAsset(env, url, "/index.json");
    const knownKeys = new Set(allCatalogs.map(({ key }) => key));
    if (catalogs?.some((key) => !knownKeys.has(key))) throw new QueryError("Unknown catalog.");
    if (language && !allCatalogs.some((item) => normalizeLanguage(item.language) === language)) {
      throw new QueryError("Unknown language.");
    }
    const allowed = new Set(allCatalogs.filter((item) =>
      (!catalogs || catalogs.includes(item.key)) &&
      (!language || normalizeLanguage(item.language) === language)
    ).map(({ key }) => key));

    const exactKey = exactTitleKey(query);
    const shardNames = [...new Set([...words, exactKey].map(shardName))];
    const shardValues = await mapConcurrent(shardNames, (name) => readAsset(env, url, `/search-index/${name}.json`));
    const shards = new Map(shardNames.map((name, i) => [name, shardValues[i]]));
    const lookup = (word) => {
      const shard = shards.get(shardName(word));
      return Object.hasOwn(shard, word) ? shard[word] : [];
    };
    const postings = words.map(lookup);
    const shortest = postings.reduce((a, b) => a.length <= b.length ? a : b);
    const others = postings.filter((list) => list !== shortest).map((list) => new Map(list));
    const exactIds = new Set(lookup(exactKey).map(([id]) => id));
    const ranked = [[], [], [], []];
    // Each posting list already follows catalog-key and numeric hymn order.
    for (const [id, titleMatch] of shortest) {
      const [catalog, number] = id.split("/");
      if (!allowed.has(catalog) || !others.every((list) => list.has(id))) continue;
      const rank = exactIds.has(id) ? 0
        : titleMatch && others.every((list) => list.get(id) === 1) ? 1
        : words.length === 1 && words[0] === number ? 2 : 3;
      ranked[rank].push(id);
    }
    const matches = ranked.flat();
    const page = matches.slice(offset, offset + limit);
    const hymns = await mapConcurrent(page, async (id) => {
      const [catalog, number] = id.split("/");
      const hymn = await readAsset(env, url, `/${catalog}/${number}/content.json`);
      return describeMatch(catalog, hymn, words);
    });
    return respond({ query, count: matches.length, offset, limit, hymns });
  } catch (error) {
    if (error instanceof QueryError) {
      return respond({ error: { code: "INVALID_QUERY", message: error.message } }, 400);
    }
    return respond({ error: { code: "SEARCH_UNAVAILABLE", message: "Search is temporarily unavailable." } }, 500);
  }
}
