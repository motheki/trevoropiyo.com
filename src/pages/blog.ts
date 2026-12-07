import { page } from "../components/layout";
import { projectCard, projectVisual } from "../components/project-card";
import { type Post, postPath, posts } from "../content/posts";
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

export function blogIndexPage(): Html {
  const content = html`
    <div class="site-container section">
      <div class="section-heading">
        <p class="eyebrow">The Work, in Detail</p>
        <h1>Selected Projects.</h1>
        <p>
          Product context, engineering decisions, and delivery across basketball technology,
          football data, and the web.
        </p>
      </div>
      <section class="project-grid" aria-label="Project case studies">
        ${posts.map((post) => projectCard(post, "h2"))}
      </section>
    </div>
  `;

  return page({
    path: "/blog/",
    title: `Case Studies | ${SITE_TITLE}`,
    description:
      "Selected software projects by Trevor Opiyo: AthletIQ, USBN, Super HN, and Ambiance. Mobile engineering, web applications, and product delivery.",
    content,
  });
}

export function blogPostPage(post: Post): Html {
  const { title, description, pubDate, updatedDate, heroImage, project } = post;

  const content = html`
    <article class="site-container section case-study">
      <a href="/blog/" class="text-link back-link">
        <span aria-hidden="true">←</span> All Case Studies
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
