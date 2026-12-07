import { imagetools } from "vite-imagetools";

interface Dimensions {
  width: number;
  height: number;
}

/**
 * Widths an image can be imported at: `import logo from "./logo.png?preset=card"`.
 * Images are never enlarged past their own size. Each preset needs a matching
 * module declaration in src/images.d.ts.
 */
const presets: Record<string, (source: Dimensions) => number> = {
  // The header logo, drawn at 44px.
  brand: () => 96,
  // The logo at the center of the hero orbit.
  emblem: () => 640,
  // Logos on project cards and case studies.
  card: () => 480,
  // Orbit satellites. Tiles keep a constant area, so wide wordmarks need more pixels.
  orbit: ({ width, height }) => (width > height * 1.2 ? 800 : 360),
};

/** Resizes preset image imports to WebP and resolves them to a `Picture`. */
export function images() {
  return imagetools({
    defaultDirectives: async (url, metadata) => {
      const preset = url.searchParams.get("preset");
      if (preset === null) return new URLSearchParams();
      const width = presets[preset];
      if (!width) throw new Error(`Unknown image preset "${preset}" for ${url.pathname}`);
      return new URLSearchParams({
        w: String(width(await metadata())),
        format: "webp",
        as: "metadata:src;width;height",
      });
    },
  });
}
