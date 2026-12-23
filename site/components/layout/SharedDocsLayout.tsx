import type { ComponentProps, ReactNode } from "react";
import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { DocsLayoutWrapper } from "./DocsLayoutWrapper";
import { NavbarDocs } from "./NavbarDocs";
import { DocsSecondaryNavMobile } from "./DocsSecondaryNav";
import { DocsPatternTracker } from "./DocsContentArea";
import { SidebarFolderItem } from "@/components/docs-sidebar/SidebarFolderItem";
import { SidebarFolderDeepLinkHandler } from "@/components/docs-sidebar/SidebarFolderDeepLinkHandler";
import { SidebarItem } from "@/components/docs-sidebar/SidebarItem";
import { SidebarSeparatorItem } from "@/components/docs-sidebar/SidebarSeparatorItem";

/**
 * Wrapper for the sidebar-based guide layout: one sticky primary header
 * (logo, search, theme) above the Fumadocs sidebar/content/TOC grid.
 * `docs-chrome-compact` sizes `--fd-nav-height` to the primary bar only
 * (see `src/overrides.css`).
 */
export function SharedDocsLayout({
  tree,
  children,
}: {
  tree: ComponentProps<typeof DocsLayout>["tree"];
  children: ReactNode;
}) {
  return (
    <div className="docs-chrome docs-chrome-compact flex min-h-screen flex-col">
      <SidebarFolderDeepLinkHandler />
      <DocsPatternTracker />
      <NavbarDocs />
      <DocsLayoutWrapper>
        <DocsLayout
          tree={tree}
          nav={{ component: <DocsSecondaryNavMobile /> }}
          sidebar={{
            enabled: true,
            collapsible: false,
            components: {
              Item: SidebarItem,
              Separator: SidebarSeparatorItem,
              Folder: SidebarFolderItem,
            },
          }}
          searchToggle={{ enabled: false }}
          themeSwitch={{ enabled: false }}
        >
          {children}
        </DocsLayout>
      </DocsLayoutWrapper>
    </div>
  );
}
