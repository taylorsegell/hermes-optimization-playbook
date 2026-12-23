"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { SECTIONS } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Section links for small screens, where the header row hides them. */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? "";
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="mobile-sections"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-line-structure bg-surface-1 text-text-tertiary transition-colors hover:text-text-secondary pointer-coarse:h-11 pointer-coarse:w-11"
      >
        {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>
      {open && (
        <ul
          id="mobile-sections"
          className="absolute inset-x-0 top-full flex flex-col border-b border-line-structure bg-surface-1 px-3 py-2 shadow-lg"
        >
          {SECTIONS.map((section) => {
            const active =
              pathname === section.path || pathname.startsWith(`${section.path}/`);
            return (
              <li key={section.path}>
                <Link
                  href={section.path}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center px-1",
                    active ? "font-medium text-text-primary" : "text-text-secondary",
                  )}
                >
                  {section.title}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
