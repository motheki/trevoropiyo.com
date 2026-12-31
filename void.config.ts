import { defineConfig } from "void/config";

const preview = process.env.CLOUDFLARE_PREVIEW_BUILD === "true";

export default defineConfig({
  // The Worker routes requests itself. src/pages contains HTML templates, not Void routes.
  sourceDir: "server",
  inference: { build: "vp build" },
  cloudflare: {
    name: "trevorsblog",
    main: "src/index.ts",
    compatibility_date: "2026-12-07",
    compatibility_flags: ["global_fetch_strictly_public", "nodejs_als"],
    version_metadata: { binding: "VERSION" },
    assets: {
      directory: "public",
      binding: "ASSETS",
      html_handling: "none",
      not_found_handling: "none",
      run_worker_first: false,
    },
    workers_dev: true,
    preview_urls: true,
    routes: preview
      ? []
      : [
          { pattern: "trevoropiyo.com", custom_domain: true },
          { pattern: "www.trevoropiyo.com", custom_domain: true },
        ],
    cache: { enabled: true },
    observability: {
      enabled: true,
      head_sampling_rate: 0.1,
      traces: { enabled: true, head_sampling_rate: 0.01 },
    },
  },
});
