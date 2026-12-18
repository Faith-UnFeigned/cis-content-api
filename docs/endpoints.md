# Endpoints

All paths are relative to `https://content.christinsong.app`.

## Catalog index

`GET /{catalog}/index.json`

Returns the compact list of hymn identifiers and titles. Example [Shona index](https://content.christinsong.app/shona/index.json).

## Hymn content

`GET /{catalog}/{number}/content.json`

Returns one hymn object with its lyrics. Example [English hymn 244](https://content.christinsong.app/english/244/content.json).

## Hymn videos

`GET /{catalog}/{number}/videos.json`

Returns curated YouTube links where a video file exists. Example [Shona hymn 108](https://content.christinsong.app/shona/108/videos.json).

## Path parameters

| Parameter | Meaning |
| --- | --- |
| `catalog` | Case-sensitive catalog key, such as `shona` or `sdah`. |
| `number` | Positive hymn number without leading zeros. |

## Responses and caching

Existing files return JSON. Missing files return an HTTP error. Check the status before parsing. Clients may receive cached content briefly after a change.
