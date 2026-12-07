// Global site data. Import it from anywhere in the site.

export const SITE_URL = "https://trevoropiyo.com";
export const SITE_TITLE = "Trevor Opiyo LLC";
export const SITE_DESCRIPTION =
  "Trevor Opiyo is a Senior Software Developer at AthletIQ, delivering applications to the App Store and web, negotiating software contracts, and coordinating teams from scope to release.";
export const LINKEDIN_URL = "https://www.linkedin.com/in/trevoropiyo";
export const GITHUB_URL = "https://github.com/motheki";

/** The public address of a path on the site. */
export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).href;
}
