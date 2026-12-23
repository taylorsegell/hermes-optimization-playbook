"use client";

import { Menu, X, ChevronRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { useSidebar } from "fumadocs-ui/components/sidebar/base";
import { useTreePath } from "fumadocs-ui/contexts/tree";

import { SECTIONS } from "@/lib/site";

/** Derive a human-readable page name from the last pathname segment. */
function pageNameFromPath(pathname: string | null): string | null {
  if (!pathname) return null;
  const slug = pathname.split("/").filter(Boolean).pop();
  if (!slug) return null;
  // "get-started" → "Get Started"
  return slug
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Mobile breadcrumb bar with hamburger to open the Fumadocs sidebar drawer.
 */
export function DocsSecondaryNavMobile() {
  const pathname = usePathname();
  const { open, setOpen } = useSidebar();
  const treePath = useTreePath();

  const activeSection = SECTIONS.find((s) => pathname?.startsWith(s.path));

  const sectionTitle =
    activeSection?.title ??
    pageNameFromPath("/" + (pathname?.split("/")[1] ?? ""));

  // Prefer tree path for page name (gives the authored title), fall back to slug
  const treeNode = treePath.length > 0 ? treePath[treePath.length - 1] : null;
  const pageName =
    (treeNode && "name" in treeNode ? treeNode.name : null) ??
    pageNameFromPath(pathname);

  const isRoot =
    (activeSection && pathname === activeSection.path) ||
    (!activeSection && pathname?.split("/").filter(Boolean).length === 1);

  return (
    <div
      className="flex items-center px-3 gap-2 md:hidden sticky z-41 bg-surface-1 border-b border-line-structure [grid-area:header] h-[var(--lf-nav-docs-secondary-height)]"
      style={{
        top: "calc(var(--fd-banner-height, 0px) + var(--lf-nav-primary-height))",
      }}
    >
      <button
        aria-label={open ? "Close Sidebar" : "Open Sidebar"}
        onClick={() => setOpen((prev) => !prev)}
        className="text-text-secondary"
      >
        {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>
      {sectionTitle && (
        <span className="text-sm text-text-tertiary">{sectionTitle}</span>
      )}
      {pageName && !isRoot && (
        <>
          <ChevronRight className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
          <span className="text-sm font-medium truncate text-text-primary">
            {pageName}
          </span>
        </>
      )}
    </div>
  );
}
