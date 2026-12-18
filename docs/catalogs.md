# Catalogs

Catalog keys are the first segment of every content URL.

## Keys and indexes

Fetch [the catalog list](https://api.christinsong.app/index.json) to discover available catalogs dynamically. Each entry contains `key`, `title`, `language` and `count`, plus `refrain_label` when provided by the source. The count is calculated from the catalog’s generated hymn index.

Use each catalog's `index.json` to list available hymns.

- [Shona](https://api.christinsong.app/shona/index.json)
- [Christ In Song](https://api.christinsong.app/english/index.json)
- [SDA Hymnal](https://api.christinsong.app/sdah/index.json)

## Source of truth

The public catalog list is generated during content sync from [cis-hymnals/v2/config.json](https://github.com/TinasheMzondiwa/cis-hymnals/blob/main/v2/config.json). Some keys identify a hymnal rather than a language. For example, `english` and `sdah` are separate catalogs.

Use the key exactly as configured. The index is the authoritative list of hymn numbers for that catalog. Numbers need not be contiguous.

## Source paths

Each entry in `v2/config.json` supplies a `source` path relative to `v2/`. For example, `"source": "english/sdah.json"` identifies the SDA Hymnal source. The sync uses this path to select changed catalogs and generate their files. The public catalog index omits this internal path.

To add a catalog, add its JSON file and an entry with a unique key, title, language and source path to the source configuration.
