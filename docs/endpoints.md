# Endpoints

All paths are relative to `https://api.christinsong.app`.

## Catalog list

`GET /index.json`

Returns the available catalogs with `key`, `title`, `language` and `count`. The count is the number of entries in the catalog’s hymn index. Use each `key` in the catalog paths below. [View the catalog list](https://api.christinsong.app/index.json).

## Catalog index

`GET /{catalog}/index.json`

Returns the compact list of hymn identifiers and titles. Example [Shona index](https://api.christinsong.app/shona/index.json).

## Hymn content

`GET /{catalog}/{number}/content.json`

Returns one hymn object with its lyrics. Example [English hymn 244](https://api.christinsong.app/english/244/content.json).

## Hymn videos

`GET /{catalog}/{number}/videos.json`

Returns an array of curated YouTube links. Existing hymns without videos return `200` with `[]`. Example [Shona hymn 108](https://api.christinsong.app/shona/108/videos.json).

## Path parameters

| Parameter | Meaning |
| --- | --- |
| `catalog` | Case-sensitive catalog key, such as `shona` or `sdah`. |
| `number` | Positive hymn number without leading zeros. |

## Responses and caching

Existing files return JSON. Unknown hymns and other missing JSON files return HTTP 404 with an `error` object containing `code` and `message`. Browser visits to unknown page paths receive a branded HTML 404. Check the status before parsing. Clients may receive cached content briefly after a change.

## API landing page

Visit [the API home](https://api.christinsong.app/) for endpoint examples and documentation links.
