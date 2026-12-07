import athletiqLogo from "../images/athletiq-logo.png?preset=orbit";
import nvenueMark from "../images/nvenue-mark.png?preset=orbit";
import systelMark from "../images/systel-mark.png?preset=orbit";
import usbnLogo from "../images/usbn-logo.webp?preset=orbit";
import type { LogoTheme, Picture } from "../picture";

/** A job on the home page's experience timeline. */
export interface Role {
  /** The role's place on the home page, as in `/#systel`. */
  id: string;
  title: string;
  company: string;
  /** Compact name for tight UI such as the hero orbit legend. */
  shortName?: string;
  /** When the job was held, such as `Jan 2024 – Sep 2025`. */
  period: string;
  summary: string;
  highlights?: string[];
  website?: string;
  /** The company's logo, sized for the hero orbit. */
  logo: Picture;
  theme: LogoTheme;
}

/** Work experience, newest first. */
export const roles: Role[] = [
  {
    id: "athletiq",
    title: "Senior Software Developer",
    company: "AthletIQ",
    period: "Dec 2025 – Present",
    summary:
      "Mobile product engineering for basketball training, player development, and performance feedback.",
    logo: athletiqLogo,
    theme: "dark",
  },
  {
    id: "usbn",
    title: "Official Technology Developer",
    company: "United States Basketball Network",
    shortName: "USBN",
    period: "Nov 2025 – May 2026",
    summary:
      "A mobile and web platform for a professional basketball league, built with Expo and React Native: teams, players, schedules, standings, news, and USBNtv.",
    website: "https://usbn.pro",
    logo: usbnLogo,
    theme: "light",
  },
  {
    id: "systel",
    title: "Product Owner",
    company: "Systel, Inc.",
    shortName: "Systel",
    period: "Jan 2024 – Sep 2025",
    summary:
      "Led a team of developers building CPQ software for industrial cost calculation and planning, set the quarterly product roadmap, and consulted stakeholders on their software needs.",
    highlights: [
      "Built a Python and Django interface for Systel’s testing and automation software, saving engineers 10 hours a week operating in-house machinery.",
      "Automated the collection and distribution of custom NVIDIA kernel software, saving thousands of hours of manual installation and remediation.",
      "Orchestrated automated testing and validation for all internal software.",
      "Coordinated the development of embedded and rack-mount server systems for multiple Fortune 500 defense contractors.",
    ],
    logo: systelMark,
    theme: "light",
  },
  {
    id: "nvenue",
    title: "Software Developer",
    company: "nVenue",
    period: "Apr 2022 – Sep 2023",
    summary: "Developed data pipelines and novel betting calculations.",
    logo: nvenueMark,
    theme: "dark",
  },
];
