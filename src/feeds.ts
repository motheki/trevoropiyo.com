import { postPath, posts } from "./content/posts";
import { type Html, html, raw } from "./html";
import { SITE_DESCRIPTION, SITE_TITLE, absoluteUrl } from "./site";

const XML_DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';

/** Wraps markup for an XML text node without escaping every tag in it. */
function cdata(markup: string): Html {
  return raw(`<![CDATA[${markup.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`);
}

export function rssFeed(): string {
  const newestFirst = posts.toSorted((a, b) => b.pubDate.valueOf() - a.pubDate.valueOf());

  const feed = html`<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
    <channel>
      <title>${SITE_TITLE}</title>
      <description>${SITE_DESCRIPTION}</description>
      <link>${absoluteUrl("/")}</link>
      ${newestFirst.map((post) => {
        const link = absoluteUrl(postPath(post));
        return html`
          <item>
            <title>${post.title}</title>
            <link>${link}</link>
            <guid isPermaLink="true">${link}</guid>
            <description>${post.description}</description>
            <pubDate>${post.pubDate.toUTCString()}</pubDate>
            <content:encoded>${cdata(post.html)}</content:encoded>
          </item>
        `;
      })}
    </channel>
  </rss>`;

  return `${XML_DECLARATION}\n${feed.value}`;
}

/** The sitemap index, kept at the address search engines already know. */
export function sitemapIndex(): string {
  const index = html`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    <sitemap><loc>${absoluteUrl("/sitemap-0.xml")}</loc></sitemap>
  </sitemapindex>`;

  return `${XML_DECLARATION}\n${index.value}`;
}

export function sitemap(): string {
  const paths = ["/", "/blog/", ...posts.map(postPath)];
  const urls = html`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    ${paths.map((path) => html`<url><loc>${absoluteUrl(path)}</loc></url>`)}
  </urlset>`;

  return `${XML_DECLARATION}\n${urls.value}`;
}
