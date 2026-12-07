import { page } from "../components/layout";
import { type Html, html } from "../html";
import { SITE_TITLE } from "../site";

export function notFoundPage(path: string): Html {
  const content = html`
    <div class="site-container section">
      <div class="section-heading">
        <p class="eyebrow">404</p>
        <h1>Page Not Found.</h1>
        <p>There is nothing at this address. It may have moved, or the link may be mistyped.</p>
      </div>
      <div class="actions">
        <a class="button" href="/">Back to Home</a>
        <a class="button button-secondary" href="/#projects">Projects</a>
      </div>
    </div>
  `;

  return page({ path, title: `Page Not Found | ${SITE_TITLE}`, content });
}
