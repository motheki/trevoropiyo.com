import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "trevorsblog",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["global_fetch_strictly_public"],
    entrypoint,
    observability: {
      enabled: true,
    },
  },
});
