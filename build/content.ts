import path from "node:path";
import MarkdownIt from "markdown-it";
import type { Plugin } from "vite-plus";
import { parse as parseYaml } from "yaml";
import { z } from "zod";

/** A calendar day, written `2026-11-16`. */
const day = z.iso.date();

/** Image paths are relative to the Markdown file. */
const frontmatterSchema = z.strictObject({
  title: z.string(),
  description: z.string(),
  pubDate: day,
  updatedDate: day.optional(),
  heroImage: z.string().optional(),
  project: z
    .strictObject({
      name: z.string(),
      // Compact name for tight UI such as the hero orbit legend.
      shortName: z.string().optional(),
      // Square mark for the hero orbit; falls back to heroImage.
      mark: z.string().optional(),
      role: z.string(),
      category: z.string(),
      order: z.number().int().nonnegative(),
      tags: z.array(z.string()),
      theme: z.enum(["light", "dark"]).default("dark"),
      website: z.url().optional(),
      repository: z.url().optional(),
    })
    .optional(),
});

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

function createRenderer() {
  const markdown = new MarkdownIt({ html: true, typographer: true });

  // Give headings GitHub-style ids so sections can be linked to.
  markdown.core.ruler.push("heading_ids", (state) => {
    const used = new Map<string, number>();
    state.tokens.forEach((token, index) => {
      if (token.type !== "heading_open") return;
      const text = (state.tokens[index + 1]?.children ?? [])
        .filter((child) => child.type === "text" || child.type === "code_inline")
        .map((child) => child.content)
        .join("");
      const slug = text
        .trim()
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s_-]/gu, "")
        .replace(/\s/g, "-");
      const repeats = used.get(slug) ?? 0;
      used.set(slug, repeats + 1);
      token.attrSet("id", repeats === 0 ? slug : `${slug}-${repeats}`);
    });
  });
  return markdown;
}

/**
 * Compiles a Markdown file with frontmatter into a module whose default export
 * is a `Post` (see src/content/posts.ts): validated frontmatter, sized images,
 * and the body rendered to HTML. Nothing is parsed when a page is requested.
 */
export function content(): Plugin {
  const markdown = createRenderer();

  return {
    name: "site:content",
    transform: {
      filter: { id: /\.md$/ },
      handler(source, id) {
        const frontmatter = FRONTMATTER.exec(source);
        if (!frontmatter)
          this.error("Expected the file to start with frontmatter between --- lines.");

        const result = frontmatterSchema.safeParse(parseYaml(frontmatter[1] ?? ""));
        if (!result.success) this.error(`Invalid frontmatter:\n${z.prettifyError(result.error)}`);
        const { pubDate, updatedDate, heroImage, project, ...text } = result.data;

        const imports: string[] = [];
        const importImage = (specifier: string) => {
          const name = `image${imports.length}`;
          imports.push(`import ${name} from ${JSON.stringify(specifier)};`);
          return name;
        };
        const date = (value: string) => `new Date(${JSON.stringify(value)})`;

        const fields = [
          `id: ${JSON.stringify(path.basename(id, ".md"))}`,
          `...${JSON.stringify(text)}`,
          `pubDate: ${date(pubDate)}`,
        ];
        if (updatedDate) fields.push(`updatedDate: ${date(updatedDate)}`);
        if (heroImage) {
          fields.push(
            `heroImage: { src: ${importImage(heroImage)}, card: ${importImage(`${heroImage}?preset=card`)} }`,
          );
        }
        if (project) {
          const { mark, ...details } = project;
          const orbitSource = mark ?? heroImage;
          const orbitImage = orbitSource
            ? `, orbitImage: ${importImage(`${orbitSource}?preset=orbit`)}`
            : "";
          fields.push(`project: { ...${JSON.stringify(details)}${orbitImage} }`);
        }
        fields.push(
          `html: ${JSON.stringify(markdown.render(source.slice(frontmatter[0].length)))}`,
        );

        return {
          code: `${imports.join("\n")}\nexport default {\n  ${fields.join(",\n  ")},\n};\n`,
          moduleType: "js",
          map: null,
        };
      },
    },
  };
}
