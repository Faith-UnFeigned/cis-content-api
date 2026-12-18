# Christ In Song API

The API powering [Christ In Song](https://www.christinsong.app) on the web and mobile.

This repository publishes hymn catalogs, lyrics and curated YouTube links as static JSON files. Cloudflare Workers Static Assets serves files from `public/`.

[API documentation](https://faith-unfeigned.github.io/cis-content-api/) · [Live API](https://api.christinsong.app) · [Christ In Song](https://www.christinsong.app)

## Quick start

Start with a catalog index and use a hymn's numeric `number` to request its content.

```sh
curl https://api.christinsong.app/shona/index.json
curl https://api.christinsong.app/shona/108/content.json
curl https://api.christinsong.app/shona/108/videos.json
```

| Endpoint | Response |
| --- | --- |
| `/{catalog}/index.json` | Array of `index`, `number` and `title` |
| `/{catalog}/{number}/content.json` | Hymn details and structured lyrics |
| `/{catalog}/{number}/videos.json` | Curated YouTube links, when available |

For example, a video list looks like this

```json
[
  {
    "youtubeId": "eE9ejrgniGM",
    "url": "https://youtu.be/eE9ejrgniGM"
  }
]
```

Keep `index` as a string to preserve leading zeros. Use `number` in URLs. Check the HTTP status before parsing a response, especially for video files that may be absent.

The current URL paths are unversioned. See [Versioning](https://faith-unfeigned.github.io/cis-content-api/versioning/) for the compatibility approach.

## Project layout

| Path | Purpose |
| --- | --- |
| `public/` | Published JSON files, organized by catalog and hymn number |
| `scripts/` | Content generation and validation |
| `docs/` | Developer documentation in Markdown |
| `zensical.toml` | Documentation site configuration |
| `wrangler.jsonc` | Cloudflare static asset configuration |

## Local development

Use Node.js 22 for the content tooling.

```sh
npm run validate
npm run dev
```

The development server prints its local URL. To deploy from a local checkout with Wrangler, run `npm run deploy`.

### Update content

Hymn content is generated from [cis-hymnals](https://github.com/TinasheMzondiwa/cis-hymnals) under `v2/`. When source changes reach its main branch, the sync workflow regenerates affected catalogs and their indexes.

For a manual sync, open **Actions → Sync hymn content → Run workflow** and enter a catalog key such as `shona` or `all`.

To generate locally from a sibling source checkout

```sh
HYMNALS_SOURCE_DIR=../cis-hymnals/v2 SYNC_CATALOGS=shona npm run sync:hymns
npm run validate
```

Manually maintained video files live at `public/<catalog>/<number>/videos.json`. Add or update a file and run validation before committing it.

## Publishing

The deployment workflow validates content on pull requests and pushes. Changes merged into `main` are deployed to Cloudflare. The sync workflow also deploys generated content.

The documentation is published separately to GitHub Pages by the **Publish documentation** workflow.

### Preview the documentation

Use Python 3.11 or newer.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-docs.txt
zensical serve
```

Open the local URL printed by Zensical. Run `zensical build --strict` to validate the generated site.

## License

© 2026 Faith Unfeigned.

The original project code and documentation are licensed under the **Apache License, Version 2.0**. The license permits use, modification and redistribution subject to its terms, including applicable notice and attribution requirements.

- [Full license](LICENSE)
- [Project notice](NOTICE)
- [License details](https://faith-unfeigned.github.io/cis-content-api/license/)

Hymn lyrics and third-party videos retain their respective rights. Their inclusion does not grant permission to reuse them under Apache 2.0.
