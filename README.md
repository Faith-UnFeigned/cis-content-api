# Christ In Song Content API

A static JSON API for hymn content. JSON files in `public/` map directly to public URLs and are served by Cloudflare Workers Static Assets. There is no database or always-running application server.

## Example endpoint

`GET /shona/108/videos.json`

The file is `public/shona/108/videos.json`. After deployment, the full URL is `https://<your-content-host>/shona/108/videos.json`.

## Content format

Video lists are JSON arrays. Each video has a `youtubeId` and canonical `url`; an optional `title` can be added when known. YouTube tracking query parameters are omitted.

```json
[
  {
    "youtubeId": "eE9ejrgniGM",
    "url": "https://youtu.be/eE9ejrgniGM"
  }
]
```

## Local workflow

- `npm run validate` checks all JSON content before publishing.
- `npm run dev` starts a local Wrangler development server.
- `npm run deploy` deploys the static assets to Cloudflare.

The `wrangler.jsonc` file points directly at `public/`; Cloudflare serves matching files as static assets and does not invoke Worker code for them.

## Automated deployment

The GitHub Actions workflow validates every pull request and push. On pushes to `main`, it also deploys with Wrangler. Configure repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Use a Cloudflare API token scoped to this account with permission to edit Workers. Never commit the token.

## Custom hostname

After the first deployment, attach a custom domain such as `content.christinsong.app` to the Worker in the Cloudflare dashboard. The domain must use Cloudflare DNS. The deployed `workers.dev` address can be used before then.

## Adding content

Add a JSON file under `public/<language>/<hymn-number>/<resource>.json`, then run `npm run validate`. Commit and push the change to deploy it. App clients keep using the same URL and receive the updated content without an app release.


## Hymn catalog synchronization

Run `Sync hymn content` from the Actions tab and choose a catalog key (such as `shona`) or `all`. Automatic syncs use the changed source JSON paths from `cis-hymnals/v2` and regenerate only affected catalog(s). A change to `v2/config.json` triggers a full sync. The source repository requires the `CIS_CONTENT_API_DISPATCH_TOKEN` Actions secret.

Catalog indexes are published as `/shona/index.json`, `/english/index.json`, and similar paths. Each contains only the source `index`, hymn `number`, and `title`. Catalog syncs update the index alongside that catalog's individual hymn content files.

## Documentation site

The developer documentation lives in `docs/` and is built with Node.js without additional dependencies. To preview it locally:

```sh
npm run docs:build
npm run docs:serve
```

Open `http://localhost:8000`. The generated `_site/` directory is ignored by Git. Edit the pages in `docs/pages/` and navigation in `docs/navigation.json`.

To publish, select **Settings → Pages → Build and deployment → GitHub Actions**. The `Publish documentation` workflow builds and deploys the site when documentation changes reach `main`.

The current API URLs are unversioned, for example `/english/244/content.json`. The package version is not a URL version. See the documentation's Versioning page for the proposed approach to future breaking changes.
