import {
  defineDocs,
  defineConfig,
  frontmatterSchema,
} from "fumadocs-mdx/config";
import lastModified from "fumadocs-mdx/plugins/last-modified";
import monokaiProLightRaw from "./lib/themes/monokai-pro-light.json";

// JSON imports widen fontStyle to `string` instead of the required literal union.
// Cast through unknown to satisfy Shiki's ThemeRegistrationAny at runtime.
const monokaiProLight = monokaiProLightRaw as unknown as any;
import remarkGfm from "remark-gfm";
import { remarkMdxMermaid } from "fumadocs-core/mdx-plugins";
import { remarkCodeFilename } from "./lib/remark-code-filename.mjs";
import { remarkGithubAlerts } from "./lib/remark-github-alerts.mjs";
import { remarkHideStepsFromToc } from "./lib/remark-hide-steps-from-toc.mjs";
import { mdxJsxToMarkdown } from "mdast-util-mdx-jsx";
import { z } from "zod";

// YAML parses unquoted dates (e.g. `date: 2023-07-19`) as JS Date objects.
// Use this helper so both string dates and Date objects are accepted and
// normalised to an ISO date string (YYYY-MM-DD).
const yamlDateField = z
  .union([z.string(), z.date().transform((d) => d.toISOString().split("T")[0])])
  .nullish();

// Base schema that adds canonical and noindex to the default frontmatter schema.
// All per-collection schemas should extend this so these fields are always parsed.
const baseFrontmatterSchema = frontmatterSchema.extend({
  canonical: z.string().nullish(),
  noindex: z.boolean().nullish(),
  // Optional SEO title override: when set, used for <title> and OG title
  // instead of the navigation title (keeps sidebar labels short).
  seoTitle: z.string().nullish(),
  // Optional per-page OG image override (site-relative path, e.g. /images/foo.jpg).
  // When set, used instead of the generated /api/og card.
  ogImage: z.string().nullish(),
});

// Schema for collections whose sidebar labels can be overridden via frontmatter.
// shortTitle takes precedence; sidebarTitle is the legacy alias.
// Both are consumed by the shortTitleTransformer registered in lib/source.ts.
const sidebarFrontmatterSchema = baseFrontmatterSchema.extend({
  shortTitle: z.string().nullish(),
  sidebarTitle: z.string().nullish(),
});

// Fields written by scripts/sync-guide.mjs for the page header.
const pageFrontmatterSchema = sidebarFrontmatterSchema.extend({
  // Small line above the title, e.g. "Chapter 05 · Make it cheap and smart".
  eyebrow: z.string().nullish(),
  // Minutes, estimated from the word count.
  readingTime: z.number().nullish(),
  // Last commit date of the page's playbook source. The last-modified plugin
  // cannot see it, because content/ is generated and not tracked.
  updated: yamlDateField,
});

export const docs = defineDocs({
  dir: "content",
  docs: { schema: pageFrontmatterSchema },
});

export default defineConfig({
  plugins: [lastModified()],
  mdxOptions: {
    remarkPlugins: [
      remarkGfm,
      remarkGithubAlerts,
      remarkMdxMermaid,
      remarkCodeFilename,
      remarkHideStepsFromToc,
    ],
    providerImportSource: "@/mdx-components",
    // Disable remark-image: many content files reference remote images via https://
    // and the plugin tries to fetch dimensions at compile time, causing build failures
    remarkImageOptions: false,
    // Teach remark-structure's mdast-util-to-markdown serializer how to handle
    // MDX JSX nodes (mdxJsxFlowElement / mdxJsxTextElement). Without this, it
    // throws "Cannot handle unknown node `mdxJsxFlowElement`" when pages contain
    // JSX components like <Callout>, <Tabs>, etc.
    remarkStructureOptions: {
      // @ts-ignore — extensions is valid in mdast-util-to-markdown but the
      // StructureOptions type doesn't expose it directly
      stringify: { extensions: [mdxJsxToMarkdown()] },
    },
    // @ts-ignore — RehypeCodeOptions types themes as BundledTheme strings but
    // Shiki's ThemeRegistrationAny (custom JSON object) is valid at runtime.
    // fumadocs automatically sets defaultColor:false so --shiki-light / --shiki-dark
    // CSS vars are generated and fumadocs-ui's CSS switches them per dark/light mode.
    rehypeCodeOptions: {
      lazy: false,
      themes: {
        light: monokaiProLight,
        dark: "monokai",
      },
    },
  },
});
