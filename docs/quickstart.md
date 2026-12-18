# Quickstart

Fetch the Shona catalog, then load a single hymn.

## Fetch the catalog

```bash
curl https://content.christinsong.app/shona/index.json
```

The response contains `index`, `number` and `title`. Preserve `index` as a string to retain leading zeros.

## Fetch a hymn

```bash
curl https://content.christinsong.app/shona/108/content.json
```

Use the numeric `number` from the index. The response includes the hymn title and structured lyric sections.

## JavaScript example

```javascript
const base = "https://content.christinsong.app";
const response = await fetch(`${base}/shona/index.json`);
if (!response.ok) throw new Error(`HTTP ${response.status}`);
const hymns = await response.json();

const hymn = await fetch(`${base}/shona/${hymns[0].number}/content.json`);
if (!hymn.ok) throw new Error(`HTTP ${hymn.status}`);
console.log(await hymn.json());
```
