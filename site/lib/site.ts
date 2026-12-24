/** Site-wide constants. Single place to change the name, URL and repo. */
export const SITE_NAME = "Hermes Optimizer";
export const SITE_URL = "https://hermesoptimizer.com";
/** Full title for the home page, search results and link previews. */
export const SITE_TITLE = "Hermes Optimizer: The Hermes Agent Optimization Playbook";
export const SITE_DESCRIPTION =
  "Run Hermes Agent so it stays cheap, fast, and actually improves the longer you use it.";
export const GUIDE_PATH = "/guide";
export const REPO_URL = "https://github.com/taylorsegell/hermes-optimization-playbook";
/** Default link-preview image, 1200x675, in public/. */
export const OG_IMAGE = { url: "/og.png", width: 1200, height: 675, alt: SITE_TITLE };
/** Who writes the guide. Used for the footer byline and structured data. */
export const AUTHOR = {
  name: "Arkitect AI",
  url: "https://x.com/taylorsegell",
} as const;

/** Top-level sections, in navigation order. */
export const SECTIONS = [
  { title: "Guide", path: "/guide" },
  { title: "Fix a problem", path: "/fix" },
  { title: "Cheat sheet", path: "/cheatsheet" },
  { title: "Templates", path: "/templates" },
  { title: "Skills", path: "/skills" },
] as const;
