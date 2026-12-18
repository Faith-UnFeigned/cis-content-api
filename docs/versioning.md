# Versioning

The current public URL contract is unversioned.

## Current paths

```text
/shona/index.json
/english/244/content.json
/shona/108/videos.json
```

The package version in `package.json` does not appear in these URLs. Updating a hymn changes content at its existing URL.

## Introducing a version

For a future breaking response change, a prefix such as `/v1/{catalog}/...` can provide a stable contract. Keep existing paths available for released apps while clients migrate. Content corrections can continue at the same URL when the response shape stays compatible.

No `/v1/` endpoints are published by the current setup.
