import { search } from "./search.js";

// Matching static assets are served directly by Cloudflare. This handler
// handles requests for paths that did not match an asset.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const isHead = request.method === "HEAD";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== "GET" && !isHead) {
      return Response.json(
        { error: { code: "METHOD_NOT_ALLOWED", message: "Use GET or HEAD." } },
        { status: 405, headers: { ...corsHeaders, Allow: "GET, HEAD, OPTIONS" } },
      );
    }

    if (url.pathname === "/search") return search(request, env, corsHeaders);

    // Return an empty list for an existing hymn without a videos.json asset.
    const videoPath = url.pathname.match(/^\/([a-z0-9-]+)\/([1-9]\d*)\/videos\.json$/);
    if (videoPath) {
      const [, catalog, number] = videoPath;
      const contentUrl = new URL(`/${catalog}/${number}/content.json`, url);
      const content = await env.ASSETS.fetch(new Request(contentUrl, { method: "HEAD" }));
      if (content.status === 200) {
        return new Response(isHead ? null : "[]", {
          status: 200,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "public, max-age=60, s-maxage=3600",
          },
        });
      }
      if (content.status !== 404) return content;
    }

    const wantsHtml = !url.pathname.toLowerCase().endsWith(".json")
      && (request.headers.get("Accept") || "").includes("text/html");

    if (wantsHtml) {
      const page = await env.ASSETS.fetch(new Request(new URL("/404", url)));
      return new Response(isHead ? null : page.body, {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "text/html; charset=utf-8" },
      });
    }

    const body = JSON.stringify({
      error: {
        code: "NOT_FOUND",
        message: "The requested resource was not found.",
      },
    });
    return new Response(isHead ? null : body, {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
    });
  },
};
