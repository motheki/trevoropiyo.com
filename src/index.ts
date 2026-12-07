import { posts } from "./content/posts";
import { rssFeed, sitemap, sitemapIndex } from "./feeds";
import type { Html } from "./html";
import { blogIndexPage, blogPostPage } from "./pages/blog";
import { homePage } from "./pages/home";
import { notFoundPage } from "./pages/not-found";

const HTML = "text/html; charset=utf-8";
const XML = "application/xml; charset=utf-8";

// Pages link to fingerprinted assets, so browsers must always check for the current page.
const CACHE_CONTROL = "public, max-age=0, must-revalidate";

function respond(body: Html | string, contentType: string, status = 200): Response {
  return new Response(String(body), {
    status,
    headers: { "content-type": contentType, "cache-control": CACHE_CONTROL },
  });
}

/** Every address the Worker answers. Static files are served before the Worker is reached. */
const routes = new Map<string, () => Response>([
  ["/", () => respond(homePage(), HTML)],
  ["/blog/", () => respond(blogIndexPage(), HTML)],
  ...posts.map((post) => [`/blog/${post.id}/`, () => respond(blogPostPage(post), HTML)] as const),
  ["/rss.xml", () => respond(rssFeed(), XML)],
  ["/sitemap-index.xml", () => respond(sitemapIndex(), XML)],
  ["/sitemap-0.xml", () => respond(sitemap(), XML)],
]);

export default {
  fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { allow: "GET, HEAD" } });
    }

    const url = new URL(request.url);
    const route = routes.get(url.pathname);
    if (route) return route();

    // Pages live at addresses with a trailing slash.
    if (routes.has(`${url.pathname}/`)) {
      url.pathname += "/";
      return Response.redirect(url.href, 308);
    }

    return respond(notFoundPage(url.pathname), HTML, 404);
  },
} satisfies ExportedHandler;
