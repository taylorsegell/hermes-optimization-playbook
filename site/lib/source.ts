import "server-only";
import { loader } from "fumadocs-core/source";
import { docs } from "fumadocs-mdx:collections/server";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Shared page-tree transformer that replaces a node's sidebar name with
shortTitle ?? sidebarTitle from frontmatter when either field is set.
Registered via pageTree.transformers in each loader so layouts call
.getPageTree() directly with no post-processing required. */
const shortTitleTransformer: any = {
  file(node: any, filePath?: string): any {
    if (!filePath) return node;
    const page = (this as any).storage.read(filePath) as
      | { data?: { shortTitle?: string; sidebarTitle?: string } }
      | undefined;
    if (!page) return node;
    const label = page.data?.shortTitle ?? page.data?.sidebarTitle;
    return typeof label === "string" ? { ...node, name: label } : node;
  },
};

/**
 * Transformer that re-types meta.json link shortcuts (e.g. `[Text](url)`) from
 * `type: "page"` to `type: "link"`.
 *
 * Without this, fumadocs' `searchPath` walks the tree depth-first and stops at
 * the first node whose URL matches the current pathname. A shortcut link placed
 * near the top of the tree can be found before the real page node nested inside
 * a folder, so `searchPath` returns a path that contains no folder ancestors —
 * meaning those folders never expand in the sidebar.
 *
 * Changing the type to "link" makes `searchPath` skip these nodes (its matcher
 * is `node.type === "page"`), so the real page node inside the folder is found
 * and its ancestor folders open correctly. The shortcut still renders as a
 * clickable sidebar link and still shows as visually active via the direct
 * `isActive(url, pathname)` comparison in the sidebar item renderer.
 *
 * Link shortcut nodes have no backing MDX file, so `filePath` is `undefined` in
 * the transformer — that is how they are distinguished from real content pages.
 */
const shortcutLinkTransformer: any = {
  file(node: any, filePath?: string): any {
    // Only link shortcuts have no backing file
    if (filePath) return node;
    return { ...node, type: "link" };
  },
};

// ---------------------------------------------------------------------------
// Loaders
// ---------------------------------------------------------------------------
export const source = loader({
  baseUrl: "/",
  source: docs.toFumadocsSource(),
  pageTree: {
    transformers: [shortcutLinkTransformer, shortTitleTransformer],
  },
});
