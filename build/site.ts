import tailwindcss from "@tailwindcss/vite";
import type { PluginOption } from "vite-plus";
import { clientAssets } from "./client-assets.ts";
import { content } from "./content.ts";
import { images } from "./images.ts";

/** Everything the site needs from Vite, shared by the build and the tests. */
export function site(): PluginOption[] {
  return [
    content(),
    images(),
    clientAssets({ styles: "src/styles/global.css", script: "src/client/main.ts" }),
    tailwindcss(),
  ];
}
