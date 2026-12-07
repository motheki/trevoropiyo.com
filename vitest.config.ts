import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vite-plus";
import { site } from "./build/site.ts";

export default defineConfig({
  plugins: [site(), cloudflareTest({ config: true })],
});
