/** Site-wide constants. Single place to change the name, URL and repo. */
export const SITE_NAME = "Hermes Optimizer";
export const SITE_URL = "https://hermesoptimizer.com";
export const SITE_DESCRIPTION =
  "Run Hermes Agent so it stays cheap, fast, and actually improves the longer you use it.";
export const GUIDE_PATH = "/guide";

/** Top-level sections, in navigation order. */
export const SECTIONS = [
  { title: "Guide", path: "/guide" },
  { title: "Fix a problem", path: "/fix" },
  { title: "Cheat sheet", path: "/cheatsheet" },
  { title: "Templates", path: "/templates" },
  { title: "Skills", path: "/skills" },
] as const;
