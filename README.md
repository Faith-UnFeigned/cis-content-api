# Christ In Song API

The API powering [Christ In Song](https://www.christinsong.app) on the web and mobile.

It serves hymn catalogs, lyrics and curated YouTube links as static JSON through Cloudflare Workers.

## Quick start

```sh
curl https://api.christinsong.app/shona/index.json
curl https://api.christinsong.app/shona/108/content.json
curl https://api.christinsong.app/shona/108/videos.json
```

## Documentation

Visit the [Christ In Song API documentation](https://faith-unfeigned.github.io/cis-content-api/) for endpoint formats, catalog sync, local development and deployment instructions.

Hymn source content lives in [cis-hymnals](https://github.com/TinasheMzondiwa/cis-hymnals).

## License

```text
Copyright (C) 2026 Faith Unfeigned

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    https://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
```

Original code and documentation are covered by [LICENSE](LICENSE). Hymn lyrics and third-party videos retain their respective rights.
