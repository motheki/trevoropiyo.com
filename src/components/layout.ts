import { devClient, lazyScripts, script, styles } from "virtual:client-assets";
import { type Html, html, raw } from "../html";
import brandLogo from "../images/trevor-opiyo-llc-logo.webp?preset=brand";
import siteLogo from "../images/trevor-opiyo-llc-logo.webp";
import { GITHUB_URL, LINKEDIN_URL, SITE_DESCRIPTION, SITE_TITLE, absoluteUrl } from "../site";

export interface PageOptions {
  /** The page's path on the site, such as `/blog/`. */
  path: string;
  title?: string;
  description?: string;
  /** The image shown when the page is shared. */
  image?: string;
  /** Load the client script; set when the page uses an interactive element. */
  interactive?: boolean;
  /**
   * Start fetching the code the client script imports on demand alongside the
   * page, instead of once the script asks for it. Set when the page is sure to need it.
   */
  preload?: boolean;
  content: Html;
}

// Let supporting browsers prepare a same-site page while its link is hovered.
const SPECULATION_RULES = JSON.stringify({
  prerender: [{ where: { href_matches: "/*" }, eagerness: "moderate" }],
});

function navLink(href: string, label: string, isCurrent = false): Html {
  return html`<a href="${href}" class="nav-link" ${isCurrent ? raw('aria-current="page"') : ""}
    >${label}</a
  >`;
}

function header(path: string): Html {
  return html`
    <header class="site-header">
      <nav class="site-container navigation" aria-label="Main navigation">
        <a href="/" class="brand" aria-label="${SITE_TITLE} — home">
          <img
            src="${brandLogo.src}"
            alt=""
            width="${brandLogo.width}"
            height="${brandLogo.height}"
            decoding="async"
            class="brand-logo"
          />
          <span> Trevor Opiyo<span class="brand-caption">Software Developer</span> </span>
        </a>
        <div class="nav-links">
          ${navLink("/#work", "Work")} ${navLink("/#services", "Expertise")}
          ${navLink("/#experience", "Experience")}
          ${navLink("/blog/", "Case Studies", path.startsWith("/blog"))}
        </div>
      </nav>
    </header>
  `;
}

function footer(): Html {
  return html`
    <footer class="site-footer">
      <div class="site-container footer-inner">
        <div>
          <p class="footer-name">${SITE_TITLE}</p>
          <p class="copyright">
            &copy; ${new Date().getUTCFullYear()} · Software, from scope to release.
          </p>
        </div>
        <nav aria-label="Footer navigation">
          <a href="${LINKEDIN_URL}"> LinkedIn <span aria-hidden="true">↗</span> </a>
          <a href="${GITHUB_URL}"> GitHub <span aria-hidden="true">↗</span> </a>
        </nav>
      </div>
    </footer>
  `;
}

/** A full HTML document: head metadata, site header and footer around the page content. */
export function page({
  path,
  title = SITE_TITLE,
  description = SITE_DESCRIPTION,
  image = siteLogo,
  interactive = false,
  preload = false,
  content,
}: PageOptions): Html {
  const canonicalUrl = absoluteUrl(path);
  const socialImage = absoluteUrl(image);

  return html`<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link rel="stylesheet" href="${styles}" />
        <link rel="icon" type="image/webp" href="${siteLogo}" />
        <link rel="sitemap" href="/sitemap-index.xml" />
        <link
          rel="alternate"
          type="application/rss+xml"
          title="${SITE_TITLE}"
          href="${absoluteUrl("/rss.xml")}"
        />
        <link rel="canonical" href="${canonicalUrl}" />
        <link rel="me" href="${LINKEDIN_URL}" />
        <title>${title}</title>
        <meta name="description" content="${description}" />
        <meta name="theme-color" content="#080f1c" />
        <meta property="og:title" content="${title}" />
        <meta property="og:description" content="${description}" />
        <meta property="og:type" content="website" />
        <meta property="og:url" content="${canonicalUrl}" />
        <meta property="og:image" content="${socialImage}" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content="${title}" />
        <meta name="twitter:description" content="${description}" />
        <meta name="twitter:image" content="${socialImage}" />
        ${devClient && html`<script type="module" src="${devClient}"></script>`}
        ${interactive && html`<script type="module" src="${script}"></script>`}
        ${
          interactive &&
          preload &&
          lazyScripts.map(
            // Low priority: the page's own styles, fonts and images come first.
            (href) => html`<link rel="modulepreload" href="${href}" fetchpriority="low" />`,
          )
        }
        <script type="speculationrules">
          ${raw(SPECULATION_RULES)}
        </script>
      </head>
      <body>
        <a class="skip-link" href="#main-content"> Skip to content </a>
        ${header(path)}
        <main id="main-content" tabindex="-1">${content}</main>
        ${footer()}
      </body>
    </html>`;
}
