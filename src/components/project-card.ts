import type { Project } from "../content/projects";
import { type Html, html } from "../html";

/** A project's logo on its brand background, with its summary and links. */
export function projectCard(project: Project): Html {
  const { id, name, role, category, description, tags, website, repository, logo, theme } = project;

  return html`
    <article id="${id}" class="project-card">
      <div class="project-visual ${theme}">
        <img
          src="${logo.src}"
          alt="${name} logo"
          width="${logo.width}"
          height="${logo.height}"
          loading="lazy"
          decoding="async"
          class="project-logo"
        />
      </div>
      <div class="project-body">
        <p class="eyebrow">${category}</p>
        <h3>${name}</h3>
        <p class="project-role">${role}</p>
        <p class="project-description">${description}</p>
        <ul class="tags" aria-label="${name} technologies and focus">
          ${tags.map((tag) => html`<li>${tag}</li>`)}
        </ul>
        ${
          (website || repository) &&
          html`
            <div class="project-links">
              ${
                website &&
                html`
                  <a href="${website}" class="text-link" aria-label="Visit ${name}">
                    Live Site <span aria-hidden="true">↗</span>
                  </a>
                `
              }
              ${
                repository &&
                html`
                  <a
                    href="${repository}"
                    class="text-link secondary-link"
                    aria-label="${name} on GitHub"
                  >
                    GitHub <span aria-hidden="true">↗</span>
                  </a>
                `
              }
            </div>
          `
        }
      </div>
    </article>
  `;
}
