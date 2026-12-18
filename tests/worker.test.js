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
