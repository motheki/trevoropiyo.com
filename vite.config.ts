import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite-plus";
import { site } from "./build/site.ts";

export default defineConfig({
  plugins: [site(), cloudflare()],
  resolve: { tsconfigPaths: true },
  lint: {
    options: { typeAware: true, typeCheck: true },
  },
});
