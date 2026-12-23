import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import React from "react";
import { Mermaid } from "@/components/Mermaid";
import { Image } from "@/components/ui/image";
import { Frame } from "@/components/Frame";
import { LangTab, LangTabs, LangTabsWithTab } from "@/components/LangTabs";
import {
  Cards,
  Card,
  Steps,
  FileTree,
  FileTreeFile,
  FileTreeFolder,
} from "@/components/docs";
import { Link as MdxLink, type LinkProps } from "@/components/ui/link";
import { Callout } from "@/components/ui/callout";
import { DocTable } from "@/components/ui/doc-table";
import { Details, Summary } from "@/components/Details";
import { FixFinder } from "@/components/interactive/FixFinder";
import { PathPicker } from "@/components/interactive/PathPicker";
import { TemplateViewer } from "@/components/interactive/TemplateViewer";
import { TokenBudgetCalculator } from "@/components/interactive/TokenBudgetCalculator";

const BLOCK_TAGS = new Set([
  "div",
  "details",
  "summary",
  "figure",
  "pre",
  "table",
  "ul",
  "ol",
  "blockquote",
  "section",
  "article",
]);

function MdxParagraph({
  children,
  ...props
}: React.HTMLAttributes<HTMLElement>) {
  const childrenArray = React.Children.toArray(children);

  const hasBlock = childrenArray.some(
    (child) =>
      React.isValidElement(child) &&
      typeof child.type === "string" &&
      BLOCK_TAGS.has(child.type),
  );
  if (hasBlock) {
    return <div {...props}>{children}</div>;
  }
  return <p {...props}>{children}</p>;
}

MdxParagraph.displayName = "MdxParagraph";

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    a: (props: LinkProps) => <MdxLink variant="underline" {...props} />,
    img: Image,
    Image,
    p: MdxParagraph,
    Frame,
    LangTabs,
    Callout,
    Tabs: LangTabsWithTab,
    Tab: LangTab,
    table: DocTable,
    Cards,
    Card,
    "Cards.Card": Card,
    Steps,
    FileTree,
    "FileTree.File": FileTreeFile,
    "FileTree.Folder": FileTreeFolder,
    Mermaid,
    PathPicker,
    FixFinder,
    TemplateViewer,
    TokenBudgetCalculator,
    details: Details,
    summary: Summary,
    Details,
    Summary,
    ...components,
  };
}

export function useMDXComponents(components?: MDXComponents): MDXComponents {
  return getMDXComponents(components);
}
