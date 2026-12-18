# JSON formats

The response shape depends on the resource.

## Catalog list

```json
[
  { "key": "shona", "title": "Kristu MuNzwiyo", "language": "Shona", "count": 300 }
]
```

Use `key` to fetch the catalog's hymn index. Titles and languages come from the source catalog metadata. `count` is calculated from the generated hymn index.

## Catalog index

```json
[
  { "index": "001", "number": 1, "title": "Ridza Tsuri" }
]
```

`index` is the source display string, `number` is the numeric URL identifier, and `title` is the source title. Some source titles may be empty.

## Hymn content

```json
{
  "index": "244",
  "number": 244,
  "title": "Come To Jesus.",
  "lyrics": [
    {
      "type": "verse",
      "index": 1,
      "lines": ["Come to Jesus, Come to Jesus,", "Come to Jesus just now;"]
    }
  ],
  "revision": 1
}
```

This example abbreviates the lyrics. A hymn can contain verses and refrains. Section `index` is present where supplied by the source. Preserve the order of sections and lines.

## Video list

```json
[
  {
    "youtubeId": "eE9ejrgniGM",
    "url": "https://youtu.be/eE9ejrgniGM"
  }
]
```

Each entry has a YouTube ID and matching URL. An optional `title` may be present. A catalog need not have a video file for every hymn.
