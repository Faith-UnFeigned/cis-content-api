# Deployment

The content API and documentation are published separately.

## Content API

Cloudflare Workers Static Assets serves matching files from `public/` directly. The Worker handles unmatched requests with a JSON or branded HTML 404 response. The API landing page is also a static asset. The deployment workflow validates JSON and deploys changes to main using Wrangler. The Worker is attached to `api.christinsong.app`.

Configure the repository Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` for deployment. Keep token values out of the repository.

## Documentation site

GitHub Pages publishes the generated documentation through the **Publish documentation** workflow. In **Settings → Pages → Build and deployment**, select **GitHub Actions**.

To preview locally, install the documentation requirements and run

```bash
python3 -m pip install -r requirements-docs.txt
zensical serve
```

Open the local URL printed by Zensical. Use `zensical build --strict` to build the site.

## Sync credentials

The source repository's `CIS_CONTENT_API_DISPATCH_TOKEN` secret allows it to notify this repository. The API sync workflow uses its Cloudflare deployment secrets to publish generated content.
