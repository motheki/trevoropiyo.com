import type { Picture, Post } from "../content/posts";
import { postPath } from "../content/posts";
import { type Html, html } from "../html";

/** A project's logo on its brand background, or its name when it has no logo. */
export function projectVisual(
  name: string,
  image: Picture | undefined,
  theme: "light" | "dark" = "dark",
): Html {
  return html`
    <div class="project-visual ${theme}">
      ${
        image
          ? html`<img
              src="${image.src}"
              alt="${name} logo"
              width="${image.width}"
              height="${image.height}"
              loading="lazy"
              decoding="async"
              class="project-logo"
            />`
          : html`<span>${name}</span>`
      }
    </div>
  `;
}

export function projectCard(post: Post, headingLevel: "h2" | "h3" = "h3"): Html {
  const { project, title, description, heroImage } = post;
  const name = project?.name ?? title;
  const href = postPath(post);
  const heading = html`<a href="${href}">${name}</a>`;

  return html`
    <article class="project-card">
      ${projectVisual(name, heroImage?.card, project?.theme)}
      <div class="project-body">
        <p class="eyebrow">${project?.category ?? "Case Study"}</p>
        ${headingLevel === "h2" ? html`<h2>${heading}</h2>` : html`<h3>${heading}</h3>`}
        ${project && html`<p class="project-role">${project.role}</p>`}
        <p class="project-description">${description}</p>
        ${
          project &&
          html`
            <ul class="tags" aria-label="${name} technologies and focus">
              ${project.tags.map((tag) => html`<li>${tag}</li>`)}
            </ul>
          `
        }
        <div class="project-links">
          <a href="${href}" class="text-link" aria-label="Read ${name} case study">
            Read Case Study <span aria-hidden="true">↗</span>
          </a>
          ${
            project?.website &&
            html`
              <a
                href="${project.website}"
                class="text-link secondary-link"
                aria-label="Visit ${name}"
              >
                Live Site <span aria-hidden="true">↗</span>
              </a>
            `
          }
          ${
            project?.repository &&
            html`
              <a
                href="${project.repository}"
                class="text-link secondary-link"
                aria-label="${name} on GitHub"
              >
                GitHub <span aria-hidden="true">↗</span>
              </a>
            `
          }
        </div>
      </div>
    </article>
  `;
}
