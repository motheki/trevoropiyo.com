import { html } from "./html";
import { absoluteUrl } from "./site";

const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';

/** The sitemap index, kept at the address search engines already know. */
export function sitemapIndex(): string {
  const index = html`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <sitemap><loc>${absoluteUrl("/sitemap-0.xml")}</loc></sitemap>
  </sitemapindex>`;

  return `${XML_DECLARATION}\n${index.value}`;
}

export function sitemap(): string {
  const paths = ["/"];
  const urls = html`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    ${paths.map((path) => html`<url><loc>${absoluteUrl(path)}</loc></url>`)}
  </urlset>`;

  return `${XML_DECLARATION}\n${urls.value}`;
}
