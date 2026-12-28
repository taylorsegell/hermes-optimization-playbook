import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared frame for the interactive pieces; `not-prose` keeps MDX styles out. */
export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "not-prose [.prose_&]:my-6 overflow-hidden rounded-sm border border-[var(--line-frame)] bg-[var(--surface-table)] text-sm text-text-secondary",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Tab strip styling shared by the path picker and the template viewer. */
export const tabListClass =
  "panel-tabs flex overflow-x-auto border-b border-[var(--line-frame)] bg-[var(--surface-table-head)]";
export const tabTriggerClass =
  "shrink-0 border-r border-[var(--line-frame)] px-4 py-2.5 pointer-coarse:py-3 text-sm text-text-secondary transition-colors hover:text-text-primary data-[state=active]:bg-[var(--surface-table)] data-[state=active]:font-medium data-[state=active]:text-text-primary";
