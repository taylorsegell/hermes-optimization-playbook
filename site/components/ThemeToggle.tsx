"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const segment =
  "inline-flex h-5 w-5 pointer-coarse:h-9 pointer-coarse:w-9 shrink-0 items-center justify-center border border-transparent text-text-secondary transition-colors hover:bg-surface-1 hover:text-text-primary";
const segmentOn =
  "border-[var(--line-control)] bg-[var(--surface-table)] text-text-primary";

/**
 * Light/dark switch. Phones get one 44px button that flips the theme, so the
 * header row keeps room for the logo; from `sm` up it is a two-part control.
 * The site defaults to dark, so that is what renders before hydration.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = !mounted || resolvedTheme !== "light";

  return (
    <>
      <button
        type="button"
        onClick={() => setTheme?.(isDark ? "light" : "dark")}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-line-structure bg-surface-1 text-text-tertiary transition-colors hover:text-text-secondary pointer-coarse:h-11 pointer-coarse:w-11 sm:hidden"
      >
        {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      </button>
      <div
        className="hidden h-[26px] w-fit items-center justify-center gap-0.5 rounded-sm border border-line-structure bg-transparent p-0.5 pointer-coarse:h-auto sm:inline-flex"
        role="group"
        aria-label="Theme"
      >
        <button
          type="button"
          onClick={() => setTheme?.("light")}
          aria-label="Switch to light mode"
          aria-pressed={!isDark}
          className={cn(segment, !isDark && segmentOn)}
        >
          <Sun className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setTheme?.("dark")}
          aria-label="Switch to dark mode"
          aria-pressed={isDark}
          className={cn(segment, isDark && segmentOn)}
        >
          <Moon className="h-3.5 w-3.5" />
        </button>
      </div>
    </>
  );
}
