import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vite-plus/test";

const ORIGIN = "https://trevoropiyo.com";
const CASE_STUDIES = [
  "athletiq-basketball-technology",
  "usbn-digital-platform",
  "super-hn-reader",
  "ambiance-football-explorer",
];

function get(path: string, init?: RequestInit) {
  return SELF.fetch(`${ORIGIN}${path}`, { redirect: "manual", ...init });
}

describe("pages", () => {
  it("renders the home page with every project in order", async () => {
    const response = await get("/");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");

    const body = await response.text();
    expect(body).toContain("<title>Trevor Opiyo LLC</title>");
    expect(body).toContain(`<link rel="canonical" href="${ORIGIN}/" />`);
    expect(body).toContain("<orbit-hero");

    const positions = CASE_STUDIES.map((id) => body.indexOf(`data-orbit-link="${id}"`));
    expect(positions.every((position) => position > 0)).toBe(true);
    expect(positions).toEqual(positions.toSorted((a, b) => a - b));
  });

  it("lets Cloudflare cache a page while browsers check for the current one", async () => {
    for (const path of ["/", "/blog/", "/rss.xml"]) {
      const response = await get(path);
      expect(response.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
      expect(response.headers.get("cloudflare-cdn-cache-control")).toBe("max-age=3600");
    }
  });

  it("keeps the home page for visitors saving data apart in caches", async () => {
    const response = await get("/", { headers: { "save-data": "on" } });
    expect(response.status).toBe(200);
    expect(response.headers.get("vary")).toBe("Save-Data");
  });

  it("lists the case studies", async () => {
    const response = await get("/blog/");
    expect(response.status).toBe(200);

    const body = await response.text();
    expect(body).toContain("<title>Case Studies | Trevor Opiyo LLC</title>");
    expect(body).toContain('aria-current="page"');
    for (const id of CASE_STUDIES) expect(body).toContain(`href="/blog/${id}/"`);
  });

  it("renders a case study from Markdown", async () => {
    const response = await get("/blog/super-hn-reader/");
    expect(response.status).toBe(200);

    const body = await response.text();
    expect(body).toContain(
      "<title>Super HN: A Focused Hacker News Reader | Trevor Opiyo LLC</title>",
    );
    expect(body).toContain(`<link rel="canonical" href="${ORIGIN}/blog/super-hn-reader/" />`);
    expect(body).toContain('<h2 id="product-scope">Product Scope</h2>');
    expect(body).toContain('<time datetime="2026-11-16T00:00:00.000Z">Nov 16, 2026</time>');
  });

  it("shows the updated date when a case study has one", async () => {
    const body = await (await get("/blog/athletiq-basketball-technology/")).text();
    expect(body).toMatch(/Updated\s+<time datetime="2026-11-16T00:00:00.000Z">/);
  });
});

describe("routing", () => {
  it("redirects to the address with a trailing slash", async () => {
    for (const path of ["/blog", "/blog/usbn-digital-platform"]) {
      const response = await get(`${path}?ref=test`);
      expect(response.status).toBe(308);
      expect(response.headers.get("location")).toBe(`${ORIGIN}${path}/?ref=test`);
    }
  });

  it("answers unknown addresses with a 404 page", async () => {
    const response = await get("/blog/not-a-case-study/");
    expect(response.status).toBe(404);
    expect(await response.text()).toContain("Page Not Found");
  });

  it("only accepts GET and HEAD", async () => {
    const response = await get("/", { method: "POST" });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET, HEAD");
  });
});

describe("feeds", () => {
  it("serves an RSS feed with every case study", async () => {
    const response = await get("/rss.xml");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/xml; charset=utf-8");

    const body = await response.text();
    expect(body.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(body.match(/<item>/g)).toHaveLength(CASE_STUDIES.length);
    expect(body).toContain(`<link>${ORIGIN}/blog/usbn-digital-platform/</link>`);
    expect(body).toContain("<pubDate>Wed, 27 May 2026 00:00:00 GMT</pubDate>");
  });

  it("serves a sitemap of every page", async () => {
    const index = await (await get("/sitemap-index.xml")).text();
    expect(index).toContain(`<loc>${ORIGIN}/sitemap-0.xml</loc>`);

    const sitemap = await (await get("/sitemap-0.xml")).text();
    const paths = ["/", "/blog/", ...CASE_STUDIES.map((id) => `/blog/${id}/`)];
    expect(sitemap.match(/<url>/g)).toHaveLength(paths.length);
    for (const path of paths) expect(sitemap).toContain(`<loc>${ORIGIN}${path}</loc>`);
  });
});
