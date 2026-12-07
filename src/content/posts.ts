/** An image file and its pixel size. */
export interface Picture {
  src: string;
  width: number;
  height: number;
}

export interface Project {
  name: string;
  /** Compact name for tight UI such as the hero orbit legend. */
  shortName?: string;
  role: string;
  category: string;
  order: number;
  tags: string[];
  theme: "light" | "dark";
  website?: string;
  repository?: string;
  /** The project's mark, or else its hero image, sized for the hero orbit. */
  orbitImage?: Picture;
}

/** A case study: one Markdown file in ./blog, compiled by build/content.ts. */
export interface Post {
  /** The file name without its extension, which is also the URL slug. */
  id: string;
  title: string;
  description: string;
  pubDate: Date;
  updatedDate?: Date;
  heroImage?: {
    /** The original file, for social cards. */
    src: string;
    card: Picture;
  };
  project?: Project;
  /** The rendered body. */
  html: string;
}

const modules = import.meta.glob<Post>("./blog/*.md", { eager: true, import: "default" });

/** Every post, in the order projects are presented: by project order, then newest first. */
export const posts: Post[] = Object.values(modules).sort(
  (a, b) =>
    (a.project?.order ?? Infinity) - (b.project?.order ?? Infinity) ||
    b.pubDate.valueOf() - a.pubDate.valueOf(),
);

export function postPath(post: Post): string {
  return `/blog/${post.id}/`;
}
