// Modules that Vite plugins provide. See build/ for where each comes from.

declare module "*.md" {
  const post: import("./content/posts").Post;
  export default post;
}

declare module "*?preset=brand" {
  const picture: import("./content/posts").Picture;
  export default picture;
}
declare module "*?preset=emblem" {
  const picture: import("./content/posts").Picture;
  export default picture;
}
declare module "*?preset=card" {
  const picture: import("./content/posts").Picture;
  export default picture;
}
declare module "*?preset=orbit" {
  const picture: import("./content/posts").Picture;
  export default picture;
}

declare module "virtual:client-assets" {
  /** The stylesheet every page links. */
  export const styles: string;
  /** The module that defines the page's interactive elements. */
  export const script: string;
  /** The chunks that module imports on demand, such as the hero scene. Empty while developing. */
  export const lazyScripts: string[];
  /** Vite's development client, which applies style changes without a reload. */
  export const devClient: string | null;
}
