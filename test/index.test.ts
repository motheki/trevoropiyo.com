import { SELF } from "cloudflare:test";
import { describe, expect, it } from "vite-plus/test";

const ORIGIN = "https://trevoropiyo.com";
const ROLES = ["athletiq", "usbn", "systel", "nvenue"];
const PROJECTS = ["super-hn", "counter-culture"];

function get(path: string, init?: RequestInit) {
  return SELF.fetch(`${ORIGIN}${path}`, { redirect: "manual", ...init });
}

describe("pages", () => {
  it("renders the home page with every employer and project in orbit, in order", async () => {
    const response = await get("/");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");

    const body = await response.text();
    expect(body).toContain("<title>Trevor Opiyo LLC</title>");
    expect(body).toContain(`<link rel="canonical" href="${ORIGIN}/" />`);
    expect(body).toContain("<orbit-hero");

    const ids = [...ROLES, ...PROJECTS];
    const positions = ids.map((id) => body.indexOf(`href="#${id}" data-orbit-link="${id}"`));
    expect(positions.every((position) => position > 0)).toBe(true);
    expect(positions).toEqual(positions.toSorted((a, b) => a - b));
    for (const id of ids) expect(body).toContain(`data-orbit-item="${id}"`);
  });

  it("lists jobs under experience and my own projects under projects", async () => {
    const body = await (await get("/")).text();
    const experience = body.slice(body.indexOf('id="experience"'), body.indexOf('id="projects"'));
    const projects = body.slice(body.indexOf('id="projects"'), body.indexOf('id="services"'));

    const employers = ["AthletIQ", "United States Basketball Network", "Systel, Inc.", "nVenue"];
    const positions = employers.map((employer) => experience.indexOf(`· ${employer}</h3>`));
    expect(positions.every((position) => position > 0)).toBe(true);
    expect(positions).toEqual(positions.toSorted((a, b) => a - b));

    // Each logo in orbit leads to the entry with its id.
    for (const id of ROLES) {
      expect(experience).toContain(`<article id="${id}">`);
      expect(projects).not.toContain(`id="${id}"`);
    }
    for (const id of PROJECTS) {
      expect(projects).toContain(`<article id="${id}" class="project-card">`);
      expect(experience).not.toContain(`id="${id}"`);
    }
  });

  it("links to nothing that has been removed", async () => {
    const body = await (await get("/")).text();
    expect(body).not.toContain("/blog/");
    expect(body).not.toContain("rss");
  });

  it("lets Cloudflare cache a page while browsers check for the current one", async () => {
    for (const path of ["/", "/sitemap-0.xml"]) {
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
});

describe("routing", () => {
  it("sends the former blog's addresses to the home page", async () => {
    for (const path of ["/blog", "/blog/", "/blog/usbn-digital-platform/"]) {
      const response = await get(`${path}?ref=test`);
      expect(response.status).toBe(308);
      expect(response.headers.get("location")).toBe(`${ORIGIN}/`);
      expect(response.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
    }
  });

  it("answers unknown addresses with a 404 page", async () => {
    for (const path of ["/rss.xml", "/blogroll", "/not-a-page/"]) {
      const response = await get(path);
      expect(response.status).toBe(404);
      expect(await response.text()).toContain("Page Not Found");
    }
  });

  it("only accepts GET and HEAD", async () => {
    const response = await get("/", { method: "POST" });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("GET, HEAD");
  });
});

describe("sitemap", () => {
  it("serves a sitemap of every page", async () => {
    const response = await get("/sitemap-index.xml");
    expect(response.headers.get("content-type")).toBe("application/xml; charset=utf-8");

    const index = await response.text();
    expect(index.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(index).toContain(`<loc>${ORIGIN}/sitemap-0.xml</loc>`);

    const sitemap = await (await get("/sitemap-0.xml")).text();
    expect(sitemap.match(/<url>/g)).toHaveLength(1);
    expect(sitemap).toContain(`<loc>${ORIGIN}/</loc>`);
  });
});
