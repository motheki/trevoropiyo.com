import type { Post } from "../content/posts";
import { postPath } from "../content/posts";
import { type Html, html } from "../html";
import centerLogo from "../images/trevor-opiyo-llc-logo.webp?preset=emblem";
import {
  SLAB_SIZE,
  fitSystem,
  orbitSpecs,
  projectOrbitPoint,
  tileSize,
} from "../shared/orbit-layout";
import { SITE_TITLE } from "../site";

const percent = (value: number) => `${value.toFixed(2)}%`;

/**
 * The site logo with project logos in orbit around it. This renders the static
 * composition; the <orbit-hero> element (src/client/orbit-hero) upgrades it to
 * the WebGL scene, reusing these images as textures once they are decoded.
 */
export function orbitHero(projects: Post[]): Html {
  const items = projects.flatMap((post) => {
    const { project } = post;
    if (!project?.orbitImage) return [];
    return [
      {
        id: post.id,
        name: project.shortName ?? project.name,
        href: postPath(post),
        image: project.orbitImage,
        background: project.theme === "light" ? "#ffffff" : "#000000",
      },
    ];
  });

  // Lay the static version out with the same orbit math the scene uses.
  const tiles = items.map((item) => tileSize(item.image.width, item.image.height));
  const specs = orbitSpecs(tiles);
  const fit = fitSystem(110, 98, specs, tiles);
  const placed = items.map((item, index) => {
    const spec = specs[index]!;
    const tile = tiles[index]!;
    const point = projectOrbitPoint(spec, spec.phase, fit.roll);
    return {
      ...item,
      style: [
        `left:${percent(50 + point.x * fit.scale)}`,
        `top:${percent(50 - point.y * fit.scale)}`,
        `width:${percent(tile.width * fit.scale)}`,
        `aspect-ratio:${tile.width.toFixed(3)}/${tile.height.toFixed(3)}`,
        `z-index:${point.z > 0 ? 2 : 0}`,
        `background:${item.background}`,
      ].join(";"),
      letterboxed: Math.abs(item.image.width / item.image.height - 1) > 0.02,
    };
  });
  const rings = specs.map((spec) =>
    Array.from({ length: 73 }, (_, sample) => {
      const point = projectOrbitPoint(spec, (sample / 72) * Math.PI * 2, fit.roll);
      return `${sample === 0 ? "M" : "L"}${(point.x * fit.scale).toFixed(2)} ${(-point.y * fit.scale).toFixed(2)}`;
    }).join(""),
  );
  const names = new Intl.ListFormat("en", { type: "conjunction" }).format(
    items.map((item) => item.name),
  );

  return html`
    <orbit-hero class="orbit">
      <div
        class="orbit-slot"
        data-orbit-slot
        role="img"
        aria-label="${SITE_TITLE} logo orbited by the logos of ${names}"
      >
        <div class="orbit-static">
          <svg viewBox="-50 -50 100 100" aria-hidden="true">
            ${rings.map((path) => html`<path d="${path}" />`)}
          </svg>
          <img
            class="orbit-center"
            data-orbit-center
            src="${centerLogo.src}"
            width="${centerLogo.width}"
            height="${centerLogo.height}"
            alt=""
            decoding="async"
            style="width:${percent(SLAB_SIZE * fit.scale)}"
          />
          ${placed.map(
            (item) => html`
              <img
                class="orbit-item${item.letterboxed ? " letterboxed" : ""}"
                data-orbit-item="${item.id}"
                data-background="${item.background}"
                src="${item.image.src}"
                width="${item.image.width}"
                height="${item.image.height}"
                alt=""
                decoding="async"
                style="${item.style}"
              />
            `,
          )}
        </div>
      </div>
      <p class="orbit-tip" data-orbit-tip aria-hidden="true"></p>
      <ul class="orbit-legend" aria-label="Projects in orbit">
        ${items.map(
          (item, index) => html`
            <li>
              <a href="${item.href}" data-orbit-link="${item.id}" data-orbit-name="${item.name}">
                <span aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
                ${item.name}
              </a>
            </li>
          `,
        )}
      </ul>
    </orbit-hero>
  `;
}
