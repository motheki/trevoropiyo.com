import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "trevorsblog",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["global_fetch_strictly_public"],
    env: {
      ASSETS: bindings.assets(),
    },
    observability: {
      enabled: true,
    },
  },
});
