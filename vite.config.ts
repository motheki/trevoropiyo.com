import { defineConfig } from "vite-plus";
import { voidPlugin } from "void";
import { site } from "./build/site.ts";

export default defineConfig({
  plugins: [site(), voidPlugin()],
  resolve: { tsconfigPaths: true },
  fmt: { ignorePatterns: ["void.lock.json"] },
  lint: {
    options: { typeAware: true, typeCheck: true },
    ignorePatterns: ["**/.void/**", "**/.cloudflare/**"],
  },
});
