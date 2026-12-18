// Local adapter for the Worker and its static asset binding.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import worker from "../src/worker.js";

const { values } = parseArgs({
  options: {
    ip: { type: "string", default: "127.0.0.1" },
    port: { type: "string", default: "8787" },
  },
});
const root = path.resolve("public");
const types = {
  ".json": "application/json; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".css": "text/css; charset=utf-8",
};

async function asset(request) {
  const url = new URL(request.url);
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); }
  catch { return new Response(null, { status: 404 }); }
  let file = path.resolve(root, "." + pathname);
  if (file !== root && !file.startsWith(root + path.sep)) return new Response(null, { status: 404 });
  try {
    if (pathname === "/") file = path.join(root, "index.html");
    else if (!path.extname(file)) {
      try { await stat(file + ".html"); file += ".html"; }
      catch { return new Response(null, { status: 404 }); }
    }
    const body = await readFile(file);
    return new Response(request.method === "HEAD" ? null : body, {
      headers: {
        "Content-Type": types[path.extname(file)] ?? "application/octet-stream",
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error) {
    if (["ENOENT", "EISDIR", "ENOTDIR"].includes(error.code)) return new Response(null, { status: 404 });
    throw error;
  }
}

const env = { ASSETS: { fetch: asset } };
createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, `http://${values.ip}:${values.port}`);
    const request = new Request(url, { method: incoming.method, headers: incoming.headers });
    let response;
    if (["GET", "HEAD"].includes(request.method)) response = await asset(request);
    if (!response || response.status === 404) response = await worker.fetch(request, env);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(request.method === "HEAD" ? undefined : Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error);
    outgoing.writeHead(500);
    outgoing.end();
  }
}).listen(Number(values.port), values.ip, () => {
  console.log(`Local Worker adapter listening on http://${values.ip}:${values.port}`);
});
