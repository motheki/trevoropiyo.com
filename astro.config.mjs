import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { defineConfig, fontProviders, memoryCache } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import cloudflare from "@astrojs/cloudflare";
import {cacheCloudflare} from "@astrojs/cloudflare/cache";

export default defineConfig({
  site: "https://trevoropiyo.com",
  integrations: [mdx(), sitemap()],
  output: "static",

  prefetch: {
    prefetchAll: true,
    defaultStrategy: "viewport",
  },

  adapter: cloudflare({
    imageService: 'compile'
  }),

  cache: {
    provider: cacheCloudflare(),
  },

  fonts: [
    {
      provider: fontProviders.google(),
      name: "Quantico",
      cssVariable: "--font-quantico",
      weights: [400, 700],
    },
  ],

  experimental: {
    clientPrerender: true,
    contentIntellisense: true,
    chromeDevtoolsWorkspace: true,
    incrementalBuild: true,
  },

  image: {
    service: {
      entrypoint: "astro/assets/services/sharp",
      config: {
        limitInputPixels: false,
      },
    },
    experimentalLayout: "constrained",
  },

  vite: {
    plugins: [tailwindcss()],
    build: {
      chunkSizeWarningLimit: 700,
    },
  },
});
