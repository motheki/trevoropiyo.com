import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import type { Manifest, Plugin } from "vite-plus";

const MODULE_ID = "virtual:client-assets";
const RESOLVED_ID = `\0${MODULE_ID}`;

interface ClientAssetsOptions {
  /** The stylesheet every page links, relative to the project root. */
  styles: string;
  /** The module that defines the interactive elements, relative to the project root. */
  script: string;
}

/**
 * The Worker writes the tags that load the client bundle, so it needs the
 * bundle's URLs. This builds the client before the Worker and exposes the URLs
 * as `virtual:client-assets`. While developing, the URLs point at the sources.
 */
export function clientAssets({ styles, script }: ClientAssetsOptions): Plugin {
  let manifest: Manifest | undefined;

  return {
    name: "site:client-assets",
    sharedDuringBuild: true,
    config() {
      return {
        environments: {
          client: {
            build: {
              manifest: true,
              rolldownOptions: { input: [styles, script] },
              // three.js is loaded on demand, in a chunk of its own.
              chunkSizeWarningLimit: 700,
            },
          },
        },
      };
    },
    buildApp: {
      order: "pre",
      async handler(builder) {
        const client = builder.environments.client;
        if (!client) throw new Error('No "client" environment to build.');
        if (!client.isBuilt) await builder.build(client);

        // The manifest is only needed here; remove it so it is not deployed with the assets.
        const manifestDir = path.resolve(builder.config.root, client.config.build.outDir, ".vite");
        const file = await readFile(path.join(manifestDir, "manifest.json"), "utf8");
        manifest = JSON.parse(file) as Manifest;
        await rm(manifestDir, { recursive: true });
      },
    },
    resolveId(id) {
      return id === MODULE_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return;
      const { base, command } = this.environment.getTopLevelConfig();

      const built = (source: string) => {
        const chunk = manifest?.[source];
        if (!chunk) throw new Error(`"${source}" is missing from the client build.`);
        return chunk.file;
      };
      /** The chunks a source imports on demand, each with the chunks it needs to run. */
      const lazy = (source: string) => {
        const files = new Set<string>();
        const add = (key: string) => {
          const chunk = manifest?.[key];
          if (!chunk || key === source || files.has(chunk.file)) return;
          files.add(chunk.file);
          chunk.imports?.forEach(add);
        };
        manifest?.[source]?.dynamicImports?.forEach(add);
        return [...files];
      };
      const url = (file: string) => base + file;
      const urls =
        command === "build"
          ? {
              styles: url(built(styles)),
              script: url(built(script)),
              lazyScripts: lazy(script).map(url),
              devClient: null,
            }
          : {
              styles: url(styles),
              script: url(script),
              lazyScripts: [],
              devClient: url("@vite/client"),
            };

      return Object.entries(urls)
        .map(([name, value]) => `export const ${name} = ${JSON.stringify(value)};`)
        .join("\n");
    },
  };
}
