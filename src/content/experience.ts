import { type Post, posts } from "./posts";

/** A job on the home page's experience timeline. */
export interface Role {
  title: string;
  company: string;
  /** When the job was held, such as `Jan 2024 – Sep 2025`. */
  period: string;
  summary: string;
  highlights?: string[];
  /** The case study that covers this work in detail. */
  caseStudy?: Post;
}

function caseStudy(id: string): Post {
  const post = posts.find((candidate) => candidate.id === id);
  if (!post) throw new Error(`No case study named "${id}"`);
  return post;
}

/** Work experience, newest first. */
export const roles: Role[] = [
  {
    title: "Senior Software Developer",
    company: "AthletIQ",
    period: "Dec 2025 – Present",
    summary:
      "Mobile product engineering for basketball training, player development, and performance feedback.",
    caseStudy: caseStudy("athletiq-basketball-technology"),
  },
  {
    title: "Official Technology Developer",
    company: "United States Basketball Network",
    period: "Nov 2025 – May 2026",
    summary:
      "A mobile and web platform for a professional basketball league, built with Expo and React Native: teams, players, schedules, standings, news, and USBNtv.",
    caseStudy: caseStudy("usbn-digital-platform"),
  },
  {
    title: "Product Owner",
    company: "Systel, Inc.",
    period: "Jan 2024 – Sep 2025",
    summary:
      "Led a team of developers building CPQ software for industrial cost calculation and planning, set the quarterly product roadmap, and consulted stakeholders on their software needs.",
    highlights: [
      "Built a Python and Django interface for Systel’s testing and automation software, saving engineers 10 hours a week operating in-house machinery.",
      "Automated the collection and distribution of custom NVIDIA kernel software, saving thousands of hours of manual installation and remediation.",
      "Orchestrated automated testing and validation for all internal software.",
      "Coordinated the development of embedded and rack-mount server systems for multiple Fortune 500 defense contractors.",
    ],
  },
  {
    title: "Software Developer",
    company: "nVenue",
    period: "Apr 2022 – Sep 2023",
    summary: "Developed data pipelines and novel betting calculations.",
  },
];

const roleCaseStudies = new Set(roles.flatMap((role) => role.caseStudy ?? []));

/** Whether a case study covers work done in a role, rather than a project of my own. */
export function isRoleCaseStudy(post: Post): boolean {
  return roleCaseStudies.has(post);
}

/** Projects of my own: the case studies no role accounts for. */
export const projects: Post[] = posts.filter((post) => post.project && !isRoleCaseStudy(post));
