# Quickstart

Fetch the Shona catalog, then load a single hymn.

## Discover catalogs

```bash
curl https://api.christinsong.app/index.json
```

Choose a `key` from the returned list to load its hymn index.

## Fetch the catalog

```bash
curl https://api.christinsong.app/shona/index.json
```

The response contains `index`, `number` and `title`. Preserve `index` as a string to retain leading zeros.

## Fetch a hymn

```bash
curl https://api.christinsong.app/shona/108/content.json
```

Use the numeric `number` from the index. The response includes the hymn title and structured lyric sections.

## JavaScript example

```javascript
const base = "https://api.christinsong.app";
const response = await fetch(`${base}/shona/index.json`);
if (!response.ok) throw new Error(`HTTP ${response.status}`);
const hymns = await response.json();

const hymn = await fetch(`${base}/shona/${hymns[0].number}/content.json`);
if (!hymn.ok) throw new Error(`HTTP ${hymn.status}`);
console.log(await hymn.json());
```

## Search

```bash
# All hymnals
curl 'https://api.christinsong.app/search?q=Jesus'

# All English-language hymnals
curl 'https://api.christinsong.app/search?q=Jesus&language=english'

# Specific hymnals
curl 'https://api.christinsong.app/search?q=Jesus&catalog=english,sdah'
```

For local development, run `npm run dev` and replace the base URL with `http://localhost:8787`. This runs the Worker handler with a local filesystem asset adapter. Use `npm run dev:worker` for Wrangler and Cloudflare runtime behavior. Content sync rebuilds the search index automatically. After editing published hymn files directly, run `npm run build:search` and commit the generated index.
