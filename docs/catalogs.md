# Catalogs

Catalog keys are the first segment of every content URL.

## Keys and indexes

Use each catalog's `index.json` to list available hymns.

- [Shona](https://content.christinsong.app/shona/index.json)
- [Christ In Song](https://content.christinsong.app/english/index.json)
- [SDA Hymnal](https://content.christinsong.app/sdah/index.json)

## Source of truth

Catalog keys come from [cis-hymnals/v2/config.json](https://github.com/TinasheMzondiwa/cis-hymnals/blob/main/v2/config.json). Some keys identify a hymnal rather than a language. For example, `english` and `sdah` are separate catalogs.

Use the key exactly as configured. The index is the authoritative list of hymn numbers for that catalog. Numbers need not be contiguous.
