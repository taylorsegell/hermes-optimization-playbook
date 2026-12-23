import { visit } from "unist-util-visit";

// GitHub alert kind -> Callout `type` prop.
const ALERT_TYPES = {
  NOTE: "info",
  TIP: "idea",
  IMPORTANT: "info",
  WARNING: "warning",
  CAUTION: "error",
};

const MARKER = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n?/;

/**
 * Turns GitHub-style alerts into <Callout> elements, so the playbook's
 * markdown renders the same idea on GitHub and on the site:
 *
 *   > [!WARNING]
 *   > Text
 */
export function remarkGithubAlerts() {
  return (tree) => {
    visit(tree, "blockquote", (node, index, parent) => {
      if (!parent || index === undefined) return;
      const first = node.children[0];
      if (first?.type !== "paragraph") return;
      const lead = first.children[0];
      if (lead?.type !== "text") return;
      const match = lead.value.match(MARKER);
      if (!match) return;

      lead.value = lead.value.slice(match[0].length);
      if (lead.value === "") first.children.shift();
      // A soft line break left at the start of the paragraph would render as
      // a stray leading newline.
      if (first.children[0]?.type === "break") first.children.shift();
      const children =
        first.children.length === 0 ? node.children.slice(1) : node.children;

      parent.children[index] = {
        type: "mdxJsxFlowElement",
        name: "Callout",
        attributes: [
          {
            type: "mdxJsxAttribute",
            name: "type",
            value: ALERT_TYPES[match[1]],
          },
        ],
        children,
      };
    });
  };
}
