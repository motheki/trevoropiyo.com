import { page } from "../components/layout";
import { orbitHero } from "../components/orbit-hero";
import { projectCard } from "../components/project-card";
import { projects, roles } from "../content/experience";
import { postPath, posts } from "../content/posts";
import { type Html, html } from "../html";
import { LINKEDIN_URL } from "../site";

const capabilities = [
  {
    number: "01",
    title: "App Store & Web Delivery",
    body: "I have delivered applications to the App Store and the web. I bring hands-on experience across mobile and web implementation, testing, release preparation, and production deployment.",
    detail: "Expo · React Native · Astro · Next.js",
  },
  {
    number: "02",
    title: "Software Contracts & Scope",
    body: "Experience negotiating software contracts and aligning expectations around scope, deliverables, and timelines—so the agreement and the engineering plan support the same outcome.",
    detail: "Contracts · Requirements · Delivery Planning",
  },
  {
    number: "03",
    title: "Project & Team Coordination",
    body: "Coordinating teams with tools like Linear, translating requirements into actionable work, and creating software timelines that make priorities, dependencies, and milestones visible.",
    detail: "Linear · Milestones · Team Communication",
  },
  {
    number: "04",
    title: "Systems & Product Engineering",
    body: "Connecting user-facing software with APIs, data workflows, and infrastructure. A background in systems programming and IT operations keeps maintainability and production support in view.",
    detail: "APIs · Data Workflows · Infrastructure",
  },
];

const deliverySteps = [
  {
    title: "Define the Work",
    body: "Scope, contracts, and shared expectations.",
  },
  {
    title: "Coordinate the Team",
    body: "Linear, clear milestones, and software timelines.",
  },
  {
    title: "Deliver the Product",
    body: "Applications released to the App Store and web.",
  },
];

export interface HomePageOptions {
  /** Fetch the hero scene's code with the page. Off for visitors who are saving data. */
  preloadScene: boolean;
}

export function homePage({ preloadScene }: HomePageOptions): Html {
  const featured = posts.filter((post) => post.project);

  const content = html`
    <section class="hero" data-orbit-stage>
      <div class="site-container hero-layer hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">Trevor Opiyo · Software &amp; Product Delivery</p>
          <h1>
            From first scope
            <br />
            to
            <span>
              App Store
              <br class="desktop-break" />
              &amp; web.
            </span>
          </h1>
          <p class="hero-intro">
            I’m a <strong>Senior Software Developer at AthletIQ</strong>. I build and ship
            applications—and help align the contracts, teams, and timelines that get them into
            people’s hands.
          </p>
          <div class="actions">
            <a class="button" href="#experience">
              Explore My Work <span aria-hidden="true">↗</span>
            </a>
          </div>
          <p class="hero-note">Mobile engineering. Web platforms. Delivery ownership.</p>
        </div>
        ${orbitHero(featured)}
      </div>
      <div class="site-container hero-layer">
        <aside class="delivery-panel" aria-labelledby="delivery-title">
          <div class="panel-heading">
            <span class="panel-marker" aria-hidden="true"></span>
            <p id="delivery-title">Engineering Beyond the Code</p>
          </div>
          <ol>
            ${deliverySteps.map(
              (step, index) => html`
                <li>
                  <span class="step-number" aria-hidden="true">0${index + 1}</span>
                  <div>
                    <h2>${step.title}</h2>
                    <p>${step.body}</p>
                  </div>
                </li>
              `,
            )}
          </ol>
          <div class="panel-footer">
            <span>Current Role</span>
            <strong>
              Senior Software Developer
              <br />
              AthletIQ
            </strong>
          </div>
        </aside>
      </div>
    </section>

    <section id="experience" class="section experience-section" aria-labelledby="experience-title">
      <div class="site-container experience-grid">
        <div class="section-heading">
          <p class="eyebrow">Experience</p>
          <h2 id="experience-title">A Developer Who Sees the Whole Project.</h2>
          <p>
            From hands-on systems support to shipping software, my work connects technical decisions
            with the people and processes behind them.
          </p>
        </div>
        <div class="experience-list">
          ${roles.map(
            ({ title, company, period, summary, highlights, caseStudy }) => html`
              <article>
                <p class="eyebrow">${period}</p>
                <h3>${title} · ${company}</h3>
                <p>${summary}</p>
                ${
                  highlights &&
                  html`
                    <ul>
                      ${highlights.map((highlight) => html`<li>${highlight}</li>`)}
                    </ul>
                  `
                }
                ${
                  caseStudy &&
                  html`
                    <div class="experience-links">
                      <a
                        href="${postPath(caseStudy)}"
                        class="text-link"
                        aria-label="Read ${company} case study"
                      >
                        Read Case Study <span aria-hidden="true">↗</span>
                      </a>
                      ${
                        caseStudy.project?.website &&
                        html`
                          <a
                            href="${caseStudy.project.website}"
                            class="text-link secondary-link"
                            aria-label="Visit ${company}"
                          >
                            Live Site <span aria-hidden="true">↗</span>
                          </a>
                        `
                      }
                    </div>
                  `
                }
              </article>
            `,
          )}
          <article>
            <p class="eyebrow">Foundation</p>
            <h3>Computer Science &amp; Systems</h3>
            <p>
              B.S. in Computer Science with a Mathematics minor from Texas Tech University. A
              systems programming background grounded in IT operations, automation, endpoint
              management, and production support.
            </p>
          </article>
        </div>
      </div>
    </section>

    <section id="projects" class="section" aria-labelledby="projects-title">
      <div class="site-container">
        <div class="section-heading">
          <p class="eyebrow">Projects</p>
          <h2 id="projects-title">
            Independent Projects.
            <br />
            The Same Delivery Mindset.
          </h2>
          <p>
            Football data and a better reading experience. Web applications I’ve built and deployed
            independently.
          </p>
        </div>
        <div class="project-grid">${projects.map((post) => projectCard(post))}</div>
      </div>
    </section>

    <section id="services" class="section expertise-section" aria-labelledby="services-title">
      <div class="site-container">
        <div class="section-heading">
          <p class="eyebrow">Expertise</p>
          <h2 id="services-title">
            Building the Software.
            <br />
            Moving the Work Forward.
          </h2>
          <p>
            Hands-on development paired with the commercial and organizational work that makes
            delivery possible.
          </p>
        </div>
        <div class="capabilities-grid">
          ${capabilities.map(
            (item) => html`
              <article class="capability">
                <span class="capability-number" aria-hidden="true">${item.number}</span>
                <h3>${item.title}</h3>
                <p>${item.body}</p>
                <p class="capability-detail">${item.detail}</p>
              </article>
            `,
          )}
        </div>
      </div>
    </section>

    <section id="contact" class="section" aria-labelledby="contact-title">
      <div class="site-container contact-panel">
        <div>
          <p class="eyebrow">Let’s Build Something Useful</p>
          <h2 id="contact-title">
            Have a Product
            <br />
            to Move Forward?
          </h2>
          <p>
            Tell me what you’re building, where things stand, and what a successful release looks
            like.
          </p>
        </div>
        <div class="contact-actions">
          <a class="text-link linkedin" href="${LINKEDIN_URL}">
            Connect on LinkedIn <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  `;

  return page({ path: "/", interactive: true, preload: preloadScene, content });
}
