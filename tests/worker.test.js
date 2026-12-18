import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

test("missing JSON returns a 404 JSON error even in a browser", async () => {
  const request = new Request("https://api.christinsong.app/shona/999999/content.json", {
    headers: { Accept: "text/html" },
  });
  const response = await worker.fetch(request, {});
  assert.equal(response.status, 404);
  assert.match(response.headers.get("Content-Type"), /application\/json/);
  assert.equal((await response.json()).error.code, "NOT_FOUND");
});

test("missing browser pages use the branded HTML asset", async () => {
  const request = new Request("https://api.christinsong.app/unknown", {
    headers: { Accept: "text/html" },
  });
  const env = { ASSETS: { fetch: async (asset) => {
    assert.equal(new URL(asset.url).pathname, "/404");
    return new Response("<h1>Page not found</h1>");
  } } };
  const response = await worker.fetch(request, env);
  assert.equal(response.status, 404);
  assert.match(response.headers.get("Content-Type"), /text\/html/);
  assert.match(await response.text(), /Page not found/);
});

test("HEAD returns the error status without a body", async () => {
  const response = await worker.fetch(new Request(
    "https://api.christinsong.app/missing.json", { method: "HEAD" },
  ), {});
  assert.equal(response.status, 404);
  assert.equal(await response.text(), "");
});

function assetsFor(files) {
  return {
    ASSETS: {
      async fetch(request) {
        const file = files[new URL(request.url).pathname];
        if (file === undefined) return new Response(null, { status: 404 });
        return new Response(request.method === "HEAD" ? null : file, {
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  };
}

test("known hymns without videos return an empty list", async () => {
  const env = assetsFor({ "/shona/108/content.json": "{}" });
  const response = await worker.fetch(new Request(
    "https://api.christinsong.app/shona/108/videos.json",
  ), env);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);
});

test("the singular filename returns 404", async () => {
  const response = await worker.fetch(new Request(
    "https://api.christinsong.app/shona/108/video.json",
  ), assetsFor({ "/shona/108/content.json": "{}" }));
  assert.equal(response.status, 404);
});

test("unknown hymns still return 404 for video lists", async () => {
  const response = await worker.fetch(new Request(
    "https://api.christinsong.app/shona/999999/videos.json",
  ), assetsFor({}));
  assert.equal(response.status, 404);
  assert.equal((await response.json()).error.code, "NOT_FOUND");
});

test("HEAD for an empty video list has no body", async () => {
  const response = await worker.fetch(new Request(
    "https://api.christinsong.app/shona/108/videos.json", { method: "HEAD" },
  ), assetsFor({ "/shona/108/content.json": "{}" }));
  assert.equal(response.status, 200);
  assert.equal(await response.text(), "");
});
