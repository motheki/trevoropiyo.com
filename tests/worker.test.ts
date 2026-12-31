import { afterAll, beforeAll, expect, it } from "vite-plus/test";
import { createTestApp, type TestApp } from "void/testing";

let app: TestApp;

beforeAll(async () => {
  app = await createTestApp();
});

afterAll(() => app.dispose());

it("reports the deployed version without caching the readiness probe", async () => {
  const response = await app.fetch("/__void/ready");
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ ready: true, versionId: expect.any(String) });
});

it("serves the home page's built assets and skips the scene preload for Save-Data", async () => {
  const home = await app.fetch("/");
  expect(home.status).toBe(200);
  expect(home.headers.get("vary")).toContain("Save-Data");
  const html = await home.text();
  expect(html).toContain('<link rel="modulepreload"');
  const assets = new Set(html.match(/\/assets\/[\w.-]+/g));
  for (const extension of ["css", "js", "webp"]) {
    expect([...assets].some((path) => path.endsWith(`.${extension}`))).toBe(true);
  }
  for (const path of assets) {
    const response = await app.fetch(path);
    expect(response.status, path).toBe(200);
    expect(response.headers.get("cache-control"), path).toContain("immutable");
  }

  const saved = await app.fetch("/", { headers: { "Save-Data": "on" } });
  expect(saved.status).toBe(200);
  const savedHtml = await saved.text();
  expect(savedHtml).toContain("<orbit-hero");
  expect(savedHtml).not.toContain("modulepreload");
});
