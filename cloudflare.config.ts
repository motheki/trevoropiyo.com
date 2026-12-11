import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
  worker: {
    name: "trevorsblog",
    compatibilityDate: "2026-12-07",
    compatibilityFlags: ["global_fetch_strictly_public"],
    entrypoint,
    workersDev: true,
    domains: ["trevoropiyo.com", "www.trevoropiyo.com"],
    cache: {
      enabled: true,
    },
    observability: {
      enabled: true,
      headSamplingRate: 0.1,
      traces: {
        enabled: true,
        headSamplingRate: 0.01,
      },
    },
  },
});
