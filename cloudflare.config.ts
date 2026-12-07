import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "trevorsblog",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["global_fetch_strictly_public"],
    observability: {
      enabled: true,
    },
    env: {
      ASSETS: bindings.assets(),
    },
  },
});
