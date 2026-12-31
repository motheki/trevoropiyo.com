import type { ExportedHandler } from "void/cloudflare";
import type { Html } from "./html";
import { homePage } from "./pages/home";
import { notFoundPage } from "./pages/not-found";
import { sitemap, sitemapIndex } from "./sitemap";

const HTML = "text/html; charset=utf-8";
const XML = "application/xml; charset=utf-8";

// Pages link to fingerprinted assets, so browsers must always check for the current page.
const CACHE_CONTROL = "public, max-age=0, must-revalidate";
// Cloudflare's cache can answer for the Worker in the meantime. It keeps each
// deployed version's responses apart, so a deploy is never held back by an old page.
const EDGE_CACHE_CONTROL = "max-age=3600";

function respond(
  body: Html | string,
  contentType: string,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return new Response(String(body), {
    status,
    headers: {
      "content-type": contentType,
      "cache-control": CACHE_CONTROL,
      "cloudflare-cdn-cache-control": EDGE_CACHE_CONTROL,
      ...headers,
    },
  });
}

function home(request: Request): Response {
  // The hero keeps its static logos for visitors who are saving data, so the
  // page leaves the scene's code out for them. Caches must keep the two apart.
  const savingData = request.headers.get("save-data")?.toLowerCase() === "on";
  return respond(homePage({ preloadScene: !savingData }), HTML, 200, { vary: "Save-Data" });
}

function movedToHome(request: Request): Response {
  // Permanent for search engines, while browsers keep checking in case the page returns.
  return new Response(null, {
    status: 308,
    headers: { location: new URL("/", request.url).href, "cache-control": CACHE_CONTROL },
  });
}

/** Every address the Worker answers. Static files are served before the Worker is reached. */
const routes = new Map<string, (request: Request) => Response>([
  ["/", home],
  ["/sitemap-index.xml", () => respond(sitemapIndex(), XML)],
  ["/sitemap-0.xml", () => respond(sitemap(), XML)],
]);

export default {
  fetch(request, env) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { allow: "GET, HEAD" } });
    }

    const url = new URL(request.url);
    // Void verifies the uploaded version before switching traffic to it.
    if (url.pathname === "/__void/ready") {
      return Response.json(
        { ready: true, versionId: env.VERSION.id },
        { headers: { "cache-control": "no-store" } },
      );
    }

    const route = routes.get(url.pathname);
    if (route) return route(request);

    // The blog is gone: its case studies became the home page's experience and projects.
    if (url.pathname === "/blog" || url.pathname.startsWith("/blog/")) return movedToHome(request);

    return respond(notFoundPage(url.pathname), HTML, 404);
  },
} satisfies ExportedHandler<VoidGeneratedEnvBindings>;
