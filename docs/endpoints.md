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

## Search hymns

`GET /search?q=Jesus`

Searches whole words in hymn titles, numbers, verses and refrains. All query words must occur somewhere in the same hymn. Matching is case-insensitive and Unicode-normalized. Words are not stemmed.

| Parameter | Meaning |
| --- | --- |
| `q` | Required search text, up to 256 characters and 20 distinct words. |
| `catalog` | Optional comma-separated catalog keys. |
| `language` | Optional language name from the catalog list, case-insensitive. |
| `limit` | Results per page, 1–20. Defaults to 20. |
| `offset` | Number of results to skip. Defaults to 0. |

### Search examples

| Search scope | Request |
| --- | --- |
| All hymnals | `/search?q=Jesus` |
| All English-language hymnals | `/search?q=Jesus&language=english` |
| Specific hymnals | `/search?q=Jesus&catalog=english,sdah` |

Use `catalog` when a hymnal is selected. Use `language` to search across hymnals in a language. When both are supplied, only catalogs matching both filters are searched.

Results prioritize exact titles, then titles containing all query words, then exact hymn numbers, followed by other matches. Ties are ordered by catalog key and hymn number. `count` is the total before pagination.

```json
{
  "query": "Jesus",
  "count": 1,
  "offset": 0,
  "limit": 20,
  "hymns": [
    {
      "catalog": "english",
      "index": "244",
      "number": 244,
      "title": "Come To Jesus.",
      "matchedIn": "title",
      "excerpt": "Come to Jesus, Come to Jesus,"
    }
  ]
}
```

The response above illustrates the shape. `matchedIn` can be `number`, `title`, `lyrics` or `mixed`. An excerpt is included when a lyric line contains a query word. Fetch the full hymn from its `content.json` path. Invalid parameters or unknown filters return HTTP 400. No matches return an empty `hymns` array.

## Path parameters

| Parameter | Meaning |
| --- | --- |
| `catalog` | Case-sensitive catalog key, such as `shona` or `sdah`. |
| `number` | Positive hymn number without leading zeros. |

## Responses and caching

Existing files return JSON. Unknown hymns and other missing JSON files return HTTP 404 with an `error` object containing `code` and `message`. Browser visits to unknown page paths receive a branded HTML 404. Check the status before parsing. Clients may receive cached content briefly after a change.

## API landing page

Visit [the API home](https://api.christinsong.app/) for endpoint examples and documentation links.
