import "server-only";
import { source } from "@/lib/source";
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL, REPO_URL } from "@/lib/site";

type Page = ReturnType<typeof source.getPages>[number];

const SECTION_TITLES: Record<string, string> = {
  guide: "Guide",
  templates: "Config templates",
  skills: "Example skills",
};

const indexable = () => source.getPages().filter((page) => !page.data.noindex);

const sectionOf = (page: Page) => SECTION_TITLES[page.slugs[0]] ?? "Reference";

/** llms.txt: a short overview and a linked list of every page (llmstxt.org). */
export function llmsIndex(): string {
  const groups = new Map<string, string[]>();
  for (const page of indexable()) {
    const line = `- [${page.data.title}](${SITE_URL}${page.url})${
      page.data.description ? `: ${page.data.description}` : ""
    }`;
    groups.set(sectionOf(page), [...(groups.get(sectionOf(page)) ?? []), line]);
  }
  return [
    `# ${SITE_TITLE}`,
    `> ${SITE_DESCRIPTION}`,
    "An independent community guide to Hermes Agent by Nous Research. It covers the settings that matter, what they cost in tokens, and fixes for common problems.",
    ...[...groups].map(([title, lines]) => `## ${title}\n\n${lines.join("\n")}`),
    `## Optional\n\n- [Full text of every page](${SITE_URL}/llms-full.txt)\n- [Source on GitHub](${REPO_URL})`,
    "",
  ].join("\n\n");
}

/** llms-full.txt: the Markdown of every plain-Markdown page in one file. */
export async function llmsFull(): Promise<string> {
  const pages = indexable().filter((page) => page.path.endsWith(".md"));
  const texts = await Promise.all(
    pages.map(async (page) => {
      const raw = await page.data.getText("raw");
      const body = raw.replace(/^---\n[\s\S]*?\n---\n+/, "").trim();
      const lead = page.data.description ? `\n\n${page.data.description}` : "";
      return `# ${page.data.title}\n\nSource: ${SITE_URL}${page.url}${lead}\n\n${body}`;
    }),
  );
  return `${texts.join("\n\n---\n\n")}\n`;
}
