"use client";

import { Search } from "lucide-react";
import { useSearchContext } from "fumadocs-ui/contexts/search";
import { cn } from "@/lib/utils";

/** Opens the built-in Fumadocs search dialog (also bound to Cmd/Ctrl+K). */
export function SearchButton({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const { setOpenSearch, enabled } = useSearchContext();
  if (!enabled) return null;
  return (
    <button
      type="button"
      aria-label="Search the guide"
      aria-keyshortcuts="/ Meta+K Control+K"
      onClick={() => setOpenSearch(true)}
      className={cn(
        "inline-flex items-center gap-2 rounded-sm border border-[var(--line-control)] bg-surface-1 text-sm text-text-tertiary transition-colors hover:text-text-secondary",
        compact ? "h-8 w-8 justify-center pointer-coarse:h-11 pointer-coarse:w-11" : "h-8 w-full max-w-sm px-3",
        className,
      )}
    >
      <Search className="h-4 w-4 shrink-0" />
      {!compact && (
        <>
          <span className="flex-1 text-left">Search the guide</span>
          <kbd className="font-mono text-xs">/</kbd>
        </>
      )}
    </button>
  );
}
