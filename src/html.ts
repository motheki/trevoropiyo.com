/** Markup that is already safe to place in a page. */
export class Html {
  constructor(readonly value: string) {}

  toString(): string {
    return this.value;
  }
}

/** Anything a template can interpolate. Strings are escaped; `false` and nullish values render nothing. */
export type Child = Html | string | number | false | null | undefined | Child[];

const ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ESCAPES[character] ?? character);
}

function render(child: Child): string {
  if (child instanceof Html) return child.value;
  if (Array.isArray(child)) return child.map(render).join("");
  if (child === false || child === null || child === undefined) return "";
  return escapeHtml(String(child));
}

/** Tagged template for HTML and XML. Interpolated values are escaped unless they are `Html`. */
export function html(strings: TemplateStringsArray, ...children: Child[]): Html {
  let markup = strings[0] ?? "";
  children.forEach((child, index) => {
    markup += render(child) + (strings[index + 1] ?? "");
  });
  return new Html(markup);
}

/** Marks a string as trusted markup, such as HTML rendered from the site's own Markdown. */
export function raw(markup: string): Html {
  return new Html(markup);
}
