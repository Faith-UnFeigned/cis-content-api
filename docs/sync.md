# Content sync

Source changes flow from cis-hymnals into the static API.

## Automatic updates

1. A change under `v2/` lands on cis-hymnals main.
2. The source workflow identifies changed JSON paths and dispatches `hymnals-updated` to this repository.
3. The sync workflow checks out the source commit, validates the request, and regenerates affected catalogs and indexes.
4. It validates the output, commits changes, and deploys the static assets to Cloudflare.

A change to `v2/config.json` regenerates all catalogs.

## Manual sync

Open **Actions → Sync hymn content → Run workflow**. Enter a catalog key such as `shona` or `all`. The workflow validates the input against the current source configuration.

## Local sync

```bash
HYMNALS_SOURCE_DIR=../cis-hymnals/v2 SYNC_CATALOGS=shona npm run sync:hymns
npm run validate
```

The generator preserves manually maintained video files. Set `SYNC_CATALOGS=all` to regenerate every catalog.
