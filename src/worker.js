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
