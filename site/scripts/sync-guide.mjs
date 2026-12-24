#!/usr/bin/env node
// Builds content/ from the playbook's approved files. The playbook (../guide,
// ../README.md, ../templates, ../skills, ../assets) is the single source of
// truth; everything this script writes is generated and gitignored.
//
// Site map (one sidebar, one group per section):
//
//   Optimization guide   /guide                  generated chapter index
//                        /guide/00-introduction  ../README.md
//                        /guide/NN-slug          ../guide/NN-slug.md
//   Core reference       /cheatsheet             ../guide/cheatsheet.md
//   Config templates     /templates              generated index
//                        /templates/<name>       ../templates/config/<name>.yaml
//   Skills               /skills                 ../skills/README.md
//                        /skills/<name>          ../skills/<name>/SKILL.md
//
//   Core reference       /token-budget           generated (calculator)
//
// Raw files are also served: /templates/config/<name>.yaml, /guide-assets/*.
// data/generated/guide-data.json carries the same facts (chapters, reader
// paths, templates, measured token numbers) for the landing page and the
// interactive components.

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLAYBOOK = path.resolve(SITE, "..");
const OUT = path.join(SITE, "content");
const REPO_URL = "https://github.com/taylorsegell/hermes-optimization-playbook";
const WORDS_PER_MINUTE = 200;

// Parts of the guide, in reading order. A chapter missing from this list fails
// the build, so a new chapter cannot be published without a deliberate place.
const PARTS = [
  ["Foundations", ["01", "02", "03", "04"]],
  ["Make it cheap and smart", ["05", "06", "07", "08"]],
  ["Make it useful", ["09", "10", "11", "12"]],
  ["Make it solid", ["13", "14", "15"]],
  ["Put it together", ["16"]],
];

const warnings = [];
const read = (...parts) => fs.readFileSync(path.join(PLAYBOOK, ...parts), "utf8");
const exists = (rel) => fs.existsSync(path.join(PLAYBOOK, rel));
const list = (dir, test) =>
  fs
    .readdirSync(path.join(PLAYBOOK, dir), { withFileTypes: true })
    .filter(test)
    .map((entry) => entry.name)
    .sort();

function write(rel, content) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function frontmatter(fields) {
  const lines = Object.entries(fields)
    .filter(([, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  return `---\n${lines.join("\n")}\n---\n\n`;
}

/**
 * Whether git can see the whole history. Deploy hosts often clone only the
 * latest commit, where every path would report that commit's date. The missing
 * history is fetched once; if that fails, dates are left out rather than wrong.
 */
let historyState;
function fullHistory() {
  if (historyState !== undefined) return historyState;
  const git = (args, options) =>
    execFileSync("git", args, {
      cwd: PLAYBOOK,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      ...options,
    }).trim();
  const shallow = () => git(["rev-parse", "--is-shallow-repository"]) === "true";
  try {
    if (shallow()) {
      try {
        git(["fetch", "--unshallow", "--quiet"], { timeout: 120_000 });
      } catch {
        // Reported below when the checkout is still shallow.
      }
    }
    historyState = !shallow();
    if (!historyState) {
      warnings.push("shallow git checkout and the history could not be fetched; page dates are left out");
    }
  } catch {
    historyState = false; // not a git checkout
  }
  return historyState;
}

/**
 * ISO date of the last commit that touched any of the playbook paths, for the
 * page's "last updated" line, structured data and sitemap. Undefined outside a
 * git checkout or for paths with no commit yet, so the date is left out rather
 * than guessed.
 */
function gitDate(...paths) {
  if (!fullHistory()) return undefined;
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cI", "--", ...paths], {
      cwd: PLAYBOOK,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return out || undefined;
  } catch {
    return undefined;
  }
}

const meta = (rel, data) => write(rel, JSON.stringify(data, null, 2) + "\n");

const readingTime = (markdown) =>
  Math.max(1, Math.round(markdown.split(/\s+/).length / WORDS_PER_MINUTE));

/** Markdown inline syntax removed, for use in plain-text attributes. */
const plain = (text) =>
  text
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*`]/g, "")
    .trim();

// ─── Links ──────────────────────────────────────────────────────────────────

/** Site URL for a playbook-relative path, or null when it has no page. */
function sitePath(resolved) {
  const p = resolved.replace(/\/$/, "");
  if (p === "README.md" || p === ".") return "/guide/00-introduction";
  if (p === "guide") return "/guide";
  if (p === "guide/cheatsheet.md") return "/cheatsheet";
  const chapter = p.match(/^guide\/([^/]+)\.md$/);
  if (chapter) return `/guide/${chapter[1]}`;
  if (p === "templates" || p === "templates/config") return "/templates";
  const template = p.match(/^templates\/config\/([^/]+)\.yaml$/);
  if (template) return `/templates/${template[1]}`;
  if (p === "skills" || p === "skills/README.md") return "/skills";
  const skill = p.match(/^skills\/([^/]+)(\/SKILL\.md)?$/);
  if (skill) return `/skills/${skill[1]}`;
  if (p.startsWith("assets/")) return `/guide-assets/${p.slice("assets/".length)}`;
  return null;
}

/** Rewrites a link target written relative to `baseDir` in the playbook. */
function rewriteTarget(target, baseDir, source) {
  if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) return target;
  const [file, hash = ""] = target.split("#");
  const anchor = hash ? `#${hash}` : "";
  const resolved = path.posix.normalize(path.posix.join(baseDir, file));
  if (!exists(resolved)) {
    warnings.push(`${source}: link target not found in the playbook: ${target}`);
  }
  const page = sitePath(resolved);
  if (page) return `${page}${anchor}`;
  // Anything else (scripts/, files inside a skill) lives on GitHub only.
  const kind = path.posix.extname(resolved) ? "blob" : "tree";
  return `${REPO_URL}/${kind}/main/${resolved.replace(/\/$/, "")}${anchor}`;
}

/** Applies `fn` to every line outside fenced code blocks. */
function mapProse(markdown, fn) {
  let fence = null;
  return markdown
    .split("\n")
    .map((line) => {
      const m = line.match(/^\s*(```+|~~~+)/);
      if (m) {
        if (!fence) fence = m[1][0];
        else if (m[1][0] === fence) fence = null;
        return line;
      }
      return fence ? line : fn(line);
    })
    .join("\n");
}

function rewriteLinks(markdown, baseDir, source) {
  return mapProse(markdown, (line) =>
    line.replace(
      /(\]\()\s*<?([^)<>\s]+)>?(\s+["'][^"']*["'])?\s*\)/g,
      (_all, open, target, title = "") =>
        `${open}${rewriteTarget(target, baseDir, source)}${title})`,
    ),
  );
}

// ─── Guide ──────────────────────────────────────────────────────────────────

/**
 * Splits a chapter into the pieces the page header renders (title, lead) and
 * the body that follows them.
 */
function parseChapter(file) {
  const source = `guide/${file}`;
  let body = read("guide", file);

  const h1 = body.match(/^# (.+)\n+/m);
  if (!h1) throw new Error(`${source}: no H1 heading`);
  body = body.replace(h1[0], "");
  // "05 · Cost & Speed: The Token Budget" -> number "05", title after the dot.
  const numbered = h1[1].trim().match(/^(\d+)\s*·\s*(.+)$/);
  const title = numbered ? numbered[2] : h1[1].trim();

  // The one-line summary: the first plain blockquote before the TL;DR. It can
  // follow a cover image, so it is not always the first line.
  const intro = body.slice(0, body.search(/^(\*\*TL;DR\*\*|## )/m));
  const lead = intro.match(/^> (?!\[!)(.+)\n+/m);
  if (lead) body = body.replace(lead[0], "");

  // The trailing "Previous · Guide index · Next" line and its rule duplicate
  // the site's own pager.
  body = body.replace(/\n+[^\n]*\(\.\.\/README\.md#the-rest-of-the-guide\)[^\n]*\s*$/, "\n");
  body = body.replace(/\n+---\s*$/, "\n");

  return {
    slug: file.replace(/\.md$/, ""),
    number: numbered?.[1],
    title,
    description: lead ? plain(lead[1]) : undefined,
    minutes: readingTime(body),
    updated: gitDate(source),
    body: rewriteLinks(body, "guide", source),
    raw: body,
  };
}

function writeGuide() {
  const chapters = list("guide", (e) => e.isFile() && /^\d+-.*\.md$/.test(e.name)).map(
    parseChapter,
  );

  const placed = new Set();
  const parts = PARTS.map(([name, numbers]) => ({
    name,
    chapters: numbers.map((number) => {
      const chapter = chapters.find((c) => c.number === number);
      if (!chapter) throw new Error(`PARTS lists chapter ${number} but none matches`);
      placed.add(chapter.slug);
      return chapter;
    }),
  }));
  const unplaced = chapters.filter((c) => !placed.has(c.slug));
  if (unplaced.length > 0) {
    throw new Error(`Chapters missing from PARTS: ${unplaced.map((c) => c.slug).join(", ")}`);
  }

  for (const part of parts) {
    for (const chapter of part.chapters) {
      write(
        `guide/${chapter.slug}.md`,
        frontmatter({
          title: chapter.title,
          shortTitle: `${Number(chapter.number)}. ${chapter.title.split(":")[0]}`,
          description: chapter.description,
          eyebrow: `Chapter ${chapter.number} · ${part.name}`,
          readingTime: chapter.minutes,
          updated: chapter.updated,
        }) + chapter.body,
      );
    }
  }

  // Introduction: the playbook README.
  let readme = read("README.md");
  const readmeTitle = readme.match(/^# (.+)\n+/m);
  readme = readme.replace(readmeTitle[0], "");
  // The centered card image is GitHub-only decoration.
  readme = readme.replace(/<p align="center">[\s\S]*?<\/p>\s*/g, "");
  const tagline = readme.match(/^\*\*(.+)\*\*\n+/);
  if (tagline) readme = readme.replace(tagline[0], "");
  const introMinutes = readingTime(readme);
  const intro = rewriteLinks(readme, ".", "README.md");
  const data = {
    title: readmeTitle[1].trim(),
    tagline: tagline ? plain(tagline[1]) : "",
    lead: intro.split("\n\n")[0].trim(),
    version: need(readme.match(/Verified against Hermes Agent (v[\d.]+)/), "README version")[1],
    closing: intro.trim().split("\n").pop().trim(),
    parts: parts.map((part) => ({
      name: part.name,
      chapters: part.chapters.map((c) => ({
        number: Number(c.number),
        title: c.title,
        description: c.description ?? "",
        minutes: c.minutes,
        href: `/guide/${c.slug}`,
      })),
    })),
    totalMinutes: 0,
    paths: readerPaths(intro),
    changes: topChanges(intro),
    budget: measuredBudget(chapters),
  };
  write(
    "guide/00-introduction.md",
    frontmatter({
      title: "Introduction",
      description: tagline ? plain(tagline[1]) : undefined,
      eyebrow: readmeTitle[1].trim(),
      readingTime: introMinutes,
      updated: gitDate("README.md"),
    }) + intro,
  );

  // Landing page: every chapter, grouped by part.
  const card = (title, description, href) =>
    `  <Card title={${JSON.stringify(title)}} description={${JSON.stringify(description)}} href="${href}" />`;
  const total = chapters.reduce((sum, c) => sum + c.minutes, introMinutes);
  data.totalMinutes = total;
  const sections = parts.map(
    (part) =>
      `## ${part.name}\n\n<Cards num={2}>\n${part.chapters
        .map((c) =>
          card(
            `${Number(c.number)}. ${c.title}`,
            `${c.description ?? ""} ${c.minutes} min.`.trim(),
            `/guide/${c.slug}`,
          ),
        )
        .join("\n")}\n</Cards>`,
  );
  write(
    "guide/index.mdx",
    frontmatter({
      title: readmeTitle[1].trim(),
      shortTitle: "Overview",
      description: tagline ? plain(tagline[1]) : undefined,
      eyebrow: `${chapters.length} chapters · about ${Math.round(total / 60)} hours`,
      updated: gitDate("guide", "README.md"),
    }) +
      `## Where do we start?\n\n<PathPicker />\n\n<Cards num={2}>\n${card("Introduction", `Where to start, and the changes that matter most. ${introMinutes} min.`, "/guide/00-introduction")}\n${card("Cheat sheet", "The whole guide on one page.", "/cheatsheet")}\n</Cards>\n\n` +
      sections.join("\n\n") +
      "\n",
  );

  meta("guide/meta.json", {
    title: "Optimization guide",
    defaultOpen: true,
    // Separators give the sidebar the same five groups as the index page.
    pages: [
      "index",
      "00-introduction",
      ...parts.flatMap((p) => [`---${p.name}---`, ...p.chapters.map((c) => c.slug)]),
    ],
  });

  return { chapters, data };
}

const need = (match, what) => {
  if (!match) throw new Error(`sync-guide: could not find ${what} in the playbook`);
  return match;
};
const links = (text) =>
  [...text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)].map((m) => ({ label: m[1], href: m[2] }));
const section = (markdown, heading) =>
  need(
    markdown.match(new RegExp(`^## ${heading}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m")),
    `README section "${heading}"`,
  )[1];

/** The README's "Where do we start?" table: one reading order per reader. */
function readerPaths(readme) {
  const rows = section(readme, "Where do we start\\?")
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .slice(2);
  if (rows.length === 0) throw new Error("sync-guide: the reader-path table is empty");
  return rows.map((row) => {
    const [label, steps] = row.split("|").slice(1, 3);
    return { label: label.trim(), steps: links(steps) };
  });
}

/** The README's numbered "changes that actually move the needle" list. */
function topChanges(readme) {
  const items = [
    ...section(readme, "The changes that actually move the needle").matchAll(
      /^\d+\. \*\*(.+?)\*\* (.*?) → (.+)$/gm,
    ),
  ];
  if (items.length === 0) throw new Error("sync-guide: the top-changes list is empty");
  return items.map((m) => ({ title: m[1], body: m[2], refs: links(m[3]) }));
}

/** Token counts measured in chapter 01, the calculator's only fixed inputs. */
function measuredBudget(chapters) {
  const text = need(
    chapters.find((c) => c.number === "01"),
    "chapter 01",
  ).raw;
  const n = (value) => Number(value.replace(/,/g, ""));
  const base = need(
    text.match(/\| Defaults, no project context file \| ([\d,]+) tokens \| ([\d,]+) tokens/),
    "the default prompt-size row in chapter 01",
  );
  const trimmed = need(
    text.match(/toolsets disabled \| ([\d,]+) tokens \| ([\d,]+) tokens/),
    "the browser/tts row in chapter 01",
  );
  const withFile = need(
    text.match(/with a ([\d.]+) KB `AGENTS\.md` \| ([\d,]+) tokens/),
    "the AGENTS.md row in chapter 01",
  );
  return {
    systemPrompt: n(base[1]),
    toolSchemas: n(base[2]),
    toolSchemasTrimmed: n(trimmed[2]),
    contextFileKb: Number(withFile[1]),
    contextFileTokens: n(withFile[2]) - n(base[1]),
  };
}

function writeReference(chapters) {
  const chapterDate = (test) => chapters.find(test)?.updated;
  const cheatsheet = parseChapter("cheatsheet.md");
  write(
    "(reference)/cheatsheet.md",
    frontmatter({
      title: cheatsheet.title,
      description: cheatsheet.description,
      eyebrow: "Core reference",
      readingTime: cheatsheet.minutes,
      updated: cheatsheet.updated,
    }) + cheatsheet.body,
  );
  write(
    "(reference)/token-budget.mdx",
    frontmatter({
      title: "Token budget calculator",
      shortTitle: "Token budget",
      description:
        "What the fixed prefix costs on every call, from the numbers measured in chapter 1.",
      eyebrow: "Core reference",
      updated: chapterDate((c) => c.number === "01"),
    }) +
      "<TokenBudgetCalculator />\n\nThe measurements and how to reproduce them are in [How Hermes Works](/guide/01-how-hermes-works#whats-in-every-request). The levers are in [Cost & Speed](/guide/05-token-budget).\n",
  );
  write(
    "(reference)/fix.mdx",
    frontmatter({
      title: "Fix a problem",
      description:
        "Find your symptom and copy the fix. Every entry comes from the troubleshooting chapter and links its source.",
      eyebrow: "Core reference",
      updated: chapterDate((c) => /troubleshooting/i.test(c.slug)),
    }) +
      "<FixFinder />\n\nBefore changing anything, climb [the diagnostic ladder](/guide/15-troubleshooting#the-diagnostic-ladder). The full chapter, with the session database recovery steps, is [Troubleshooting](/guide/15-troubleshooting).\n",
  );
  meta("(reference)/meta.json", {
    title: "Core reference",
    defaultOpen: true,
    pages: ["fix", "cheatsheet", "token-budget"],
  });
}

// ─── Fixes ──────────────────────────────────────────────────────────────────

/** Inline markdown (code, bold, links) as tokens the site can render. */
function inlineTokens(md) {
  const out = [];
  const re =
    /`([^`]+)`|\[((?:[^\]`]|`[^`]*`)*)\]\(([^)\s]+)\)|\*\*((?:[^*]|\*(?!\*))+)\*\*/g;
  let last = 0;
  const text = (v) => v && out.push({ t: "text", v });
  for (const m of md.matchAll(re)) {
    text(md.slice(last, m.index));
    if (m[1] !== undefined) out.push({ t: "code", v: m[1] });
    else if (m[3] !== undefined) out.push({ t: "link", href: m[3], c: inlineTokens(m[2]) });
    else out.push({ t: "strong", c: inlineTokens(m[4]) });
    last = m.index + m[0].length;
  }
  text(md.slice(last));
  return out;
}

/** Cells of one markdown table row; pipes inside code or escaped stay put. */
function tableCells(line) {
  const cells = [];
  let cell = "";
  let code = false;
  const inner = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === "\\" && inner[i + 1] === "|") {
      cell += "|";
      i++;
    } else if (ch === "`") {
      code = !code;
      cell += ch;
    } else if (ch === "|" && !code) {
      cells.push(cell.trim());
      cell = "";
    } else cell += ch;
  }
  cells.push(cell.trim());
  return cells;
}

const headingAnchor = (title) =>
  title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .trim()
    .replace(/\s/g, "-");

/**
 * The troubleshooting chapter's symptom tables as data. A table counts when
 * its header has "Symptom" and "Fix", or is the "Problem | Issue" list of
 * known open problems (which get no fix).
 */
function buildFixes(chapters) {
  const chapter = chapters.find((c) => /troubleshooting/i.test(c.slug));
  if (!chapter) {
    warnings.push("no troubleshooting chapter found; the Fix a problem page will be empty");
    return { chapterHref: "/guide", groups: [] };
  }
  const groups = [];
  let heading = null;
  let header = null;
  for (const line of chapter.body.split("\n")) {
    const h = line.match(/^## (.+)$/);
    if (h) {
      heading = h[1].trim();
      header = null;
      continue;
    }
    if (!line.trim().startsWith("|")) {
      header = null;
      continue;
    }
    const cells = tableCells(line);
    if (!header) {
      header = cells.map((c) => c.toLowerCase());
      continue;
    }
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
    const col = (name) => {
      const i = header.indexOf(name);
      return i >= 0 && cells[i] ? cells[i] : undefined;
    };
    const symptom = col("symptom") ?? col("problem");
    const fix = col("fix");
    const source = col("source") ?? col("issue");
    if (!symptom || (!fix && !header.includes("problem"))) continue;
    const name = plain(heading ?? "Other").replace(/\s*\(no confirmed fix\)/i, "");
    let group = groups.find((g) => g.name === name);
    if (!group) groups.push((group = { name, anchor: headingAnchor(heading ?? ""), items: [] }));
    const cause = col("cause");
    group.items.push({
      symptom: inlineTokens(symptom),
      ...(cause ? { cause: inlineTokens(cause) } : {}),
      ...(fix ? { fix: inlineTokens(fix) } : {}),
      ...(source ? { source: inlineTokens(source) } : {}),
      text: plain([name, symptom, cause, fix].filter(Boolean).join(" ")).toLowerCase(),
    });
  }
  return { chapterHref: `/guide/${chapter.slug}`, groups };
}

// ─── Templates ──────────────────────────────────────────────────────────────

function writeTemplates(chapters) {
  const files = list("templates/config", (e) => e.isFile() && e.name.endsWith(".yaml"));
  const templates = [];
  for (const file of files) {
    const name = file.replace(/\.yaml$/, "");
    const yaml = read("templates/config", file);
    // First comment line: "# Hermes Agent — lean config (cost-optimized, …)".
    const headline = yaml.match(/^#\s*(.+)$/m)?.[1].replace(/^Hermes Agent\s*[—-]\s*/, "");
    const description = headline
      ? headline.charAt(0).toUpperCase() + headline.slice(1)
      : undefined;
    const explained = yaml.match(/^#\s*Explained in:\s*(guide\/\S+\.md)/m)?.[1];
    const chapter = explained && chapters.find((c) => `guide/${c.slug}.md` === explained);

    const intro = [
      `[Download \`${file}\`](/templates/config/${file})`,
      chapter ? `Explained in [${chapter.title}](/guide/${chapter.slug})` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    write(
      `templates/${name}.md`,
      frontmatter({
        title: file,
        shortTitle: name,
        description,
        eyebrow: "Config template",
        updated: gitDate(`templates/config/${file}`),
      }) + `${intro}\n\n\`\`\`\`yaml\n${yaml.trimEnd()}\n\`\`\`\`\n`,
    );
    templates.push({
      name,
      file,
      description: description ?? "",
      yaml: yaml.trimEnd(),
      href: `/templates/${name}`,
      download: `/templates/config/${file}`,
      chapter: chapter ? { title: chapter.title, href: `/guide/${chapter.slug}` } : null,
    });
  }
  write(
    "templates/index.mdx",
    frontmatter({
      title: "Config templates",
      shortTitle: "Overview",
      description: "Drop-in config.yaml files from the guide.",
      eyebrow: "Templates",
      updated: gitDate("templates"),
    }) + "<TemplateViewer />\n",
  );
  meta("templates/meta.json", {
    title: "Config templates",
    pages: ["index", ...files.map((f) => f.replace(/\.yaml$/, ""))],
  });
  return templates;
}

// ─── Skills ─────────────────────────────────────────────────────────────────

function writeSkills() {
  const names = list("skills", (e) => e.isDirectory() && exists(`skills/${e.name}/SKILL.md`));
  const skills = [];
  for (const name of names) {
    const source = `skills/${name}/SKILL.md`;
    const raw = read(source);
    const fm = raw.match(/^---\n([\s\S]*?)\n---\n+/);
    const field = (key) => fm?.[1].match(new RegExp(`^${key}:\\s*(.+)$`, "m"))?.[1].trim();
    let body = fm ? raw.slice(fm[0].length) : raw;
    body = body.replace(/^# .+\n+/, "");
    skills.push({
      name: field("name") ?? name,
      description: field("description")?.replace(/^["']|["']$/g, "") ?? "",
      href: `/skills/${name}`,
    });
    write(
      `skills/${name}.md`,
      frontmatter({
        title: field("name") ?? name,
        description: field("description")?.replace(/^["']|["']$/g, ""),
        eyebrow: "Skill",
        updated: gitDate(`skills/${name}`),
      }) +
        `[Source on GitHub](${REPO_URL}/tree/main/skills/${name})\n\n` +
        rewriteLinks(body, `skills/${name}`, source),
    );
  }

  let index = read("skills/README.md");
  const title = index.match(/^# (.+)\n+/m);
  index = index.replace(title[0], "");
  write(
    "skills/index.md",
    frontmatter({
      title: title[1].trim(),
      shortTitle: "Overview",
      eyebrow: "Skills",
      updated: gitDate("skills"),
    }) +
      rewriteLinks(index, "skills", "skills/README.md"),
  );
  meta("skills/meta.json", { title: "Skills", pages: ["index", ...names] });
  return skills;
}

// ─── Run ────────────────────────────────────────────────────────────────────

function copyDir(from, to) {
  if (!fs.existsSync(from)) return;
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, {
    recursive: true,
    filter: (src) => path.basename(src) !== ".DS_Store",
  });
}

fs.rmSync(OUT, { recursive: true, force: true });
const { chapters, data } = writeGuide();
writeReference(chapters);
data.templates = writeTemplates(chapters);
data.skills = writeSkills();
data.fixes = buildFixes(chapters);
const dataFile = path.join(SITE, "data", "generated", "guide-data.json");
fs.mkdirSync(path.dirname(dataFile), { recursive: true });
fs.writeFileSync(dataFile, JSON.stringify(data, null, 2) + "\n");
meta("meta.json", {
  title: "Hermes Optimizer",
  pages: ["guide", "(reference)", "templates", "skills"],
});

copyDir(path.join(PLAYBOOK, "templates"), path.join(SITE, "public", "templates"));
copyDir(path.join(PLAYBOOK, "assets"), path.join(SITE, "public", "guide-assets"));

for (const warning of warnings) console.warn(`sync-guide: warning: ${warning}`);
console.log(`sync-guide: wrote content for ${chapters.length} chapters`);
