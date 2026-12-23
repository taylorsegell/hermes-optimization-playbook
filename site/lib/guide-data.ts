import raw from "@/data/generated/guide-data.json";

/**
 * Facts extracted from the playbook by scripts/sync-guide.mjs. Nothing here is
 * written by hand: change the playbook and run `pnpm sync`.
 */
export type Link = { label: string; href: string };

export type Chapter = {
  number: number;
  title: string;
  description: string;
  minutes: number;
  href: string;
};

export type Template = {
  name: string;
  file: string;
  description: string;
  yaml: string;
  href: string;
  download: string;
  chapter: { title: string; href: string } | null;
};

/** Inline markdown, tokenised at build time. */
export type InlineToken =
  | { t: "text"; v: string }
  | { t: "code"; v: string }
  | { t: "strong"; c: InlineToken[] }
  | { t: "link"; href: string; c: InlineToken[] };

export type Fix = {
  symptom: InlineToken[];
  cause?: InlineToken[];
  /** Absent for known open problems. */
  fix?: InlineToken[];
  source?: InlineToken[];
  /** Lowercase plain text, for filtering. */
  text: string;
};

export type GuideData = {
  title: string;
  tagline: string;
  /** Markdown (inline only). */
  lead: string;
  version: string;
  closing: string;
  totalMinutes: number;
  parts: { name: string; chapters: Chapter[] }[];
  paths: { label: string; steps: Link[] }[];
  /** `body` is inline markdown. */
  changes: { title: string; body: string; refs: Link[] }[];
  /** Tokens measured on a default install, from chapter 01. */
  budget: {
    systemPrompt: number;
    toolSchemas: number;
    toolSchemasTrimmed: number;
    contextFileKb: number;
    contextFileTokens: number;
  };
  templates: Template[];
  skills: { name: string; description: string; href: string }[];
  /** Chapter 15's symptom tables, for the "Fix a problem" page. */
  fixes: { chapterHref: string; groups: { name: string; anchor: string; items: Fix[] }[] };
};

export const guideData = raw as GuideData;

export const chapters: Chapter[] = guideData.parts.flatMap((p) => p.chapters);

/** The chapter a guide URL points at, ignoring any anchor. */
export function chapterForHref(href: string): Chapter | undefined {
  const path = href.split("#")[0];
  return chapters.find((c) => c.href === path);
}
