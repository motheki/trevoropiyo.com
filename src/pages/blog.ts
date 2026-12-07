import { page } from "../components/layout";
import { projectVisual } from "../components/project-card";
import { isRoleCaseStudy } from "../content/experience";
import { type Post, postPath } from "../content/posts";
import { type Html, html, raw } from "../html";
import { SITE_TITLE } from "../site";

// Dates in posts are calendar days, stored as midnight UTC.
const dateFormat = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function formattedDate(date: Date): Html {
  return html`<time datetime="${date.toISOString()}">${dateFormat.format(date)}</time>`;
}

export function blogPostPage(post: Post): Html {
  const { title, description, pubDate, updatedDate, heroImage, project } = post;
  // Back to the part of the home page that lists this case study.
  const section = isRoleCaseStudy(post)
    ? { href: "/#experience", name: "Experience" }
    : { href: "/#projects", name: "Projects" };

  const content = html`
    <article class="site-container section case-study">
      <a href="${section.href}" class="text-link back-link">
        <span aria-hidden="true">←</span> ${section.name}
      </a>
      <header class="article-header">
        <p class="eyebrow">${project?.category ?? "Case Study"}</p>
        <h1>${title}</h1>
        <p class="article-description">${description}</p>
        <div class="article-meta">
          ${project && html`<p>${project.role}</p>`}
          <p>${updatedDate ? "Updated" : "Published"} ${formattedDate(updatedDate ?? pubDate)}</p>
        </div>
        ${
          project &&
          html`
            <ul class="tags" aria-label="Technologies and focus">
              ${project.tags.map((tag) => html`<li>${tag}</li>`)}
            </ul>
          `
        }
      </header>
      ${
        heroImage &&
        html`
          <div class="article-visual">
            ${projectVisual(project?.name ?? title, heroImage.card, project?.theme)}
          </div>
        `
      }
      <div class="case-study-content">${raw(post.html)}</div>
    </article>
  `;

  return page({
    path: postPath(post),
    title: `${title} | ${SITE_TITLE}`,
    description,
    image: heroImage?.src,
    content,
  });
}
