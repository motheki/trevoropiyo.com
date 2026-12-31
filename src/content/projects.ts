import counterCultureLogo from "../images/counter-culture-logo.webp?preset=card";
import counterCultureMark from "../images/counter-culture-mark-dark.png?preset=orbit";
import superHnLogo from "../images/super-hn-logo.png?preset=card";
import superHnOrbitLogo from "../images/super-hn-logo.png?preset=orbit";
import type { LogoTheme, Picture } from "../picture";

/** A project of my own, shown as a card on the home page. */
export interface Project {
  /** The project's place on the home page, as in `/#super-hn`. */
  id: string;
  name: string;
  role: string;
  category: string;
  description: string;
  tags: string[];
  website?: string;
  repository?: string;
  /** The logo on the project's card. */
  logo: Picture;
  /** The project's mark, sized for the hero orbit. */
  orbitLogo: Picture;
  theme: LogoTheme;
}

/** Independent projects, in the order they are presented. */
export const projects: Project[] = [
  {
    id: "super-hn",
    name: "Super HN",
    role: "Web Development & Deployment",
    category: "Open Source · Reading Experience",
    description:
      "A server-rendered Hacker News reader built with Void and Vite+ on Cloudflare Workers, with a focus on readable discussions and resilient data access.",
    tags: ["Void", "Vite+", "TypeScript", "Cloudflare Workers"],
    website: "https://superhn.org",
    repository: "https://github.com/motheki/super-hacker-news",
    logo: superHnLogo,
    orbitLogo: superHnOrbitLogo,
    theme: "light",
  },
  {
    id: "counter-culture",
    name: "Counter Culture",
    role: "Full-Stack Web Development",
    category: "Sports Data · Web Application",
    description:
      "An NFL and college football statistics explorer that connects player histories, team schedules, and game data through a focused, searchable web experience.",
    tags: ["React", "Convex", "Cloudflare Workers"],
    website: "https://counter-culture.cc",
    logo: counterCultureLogo,
    orbitLogo: counterCultureMark,
    theme: "light",
  },
];
