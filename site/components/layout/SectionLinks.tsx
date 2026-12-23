"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECTIONS } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Top-level section links in the primary header, with the current one marked. */
export function SectionLinks() {
  const pathname = usePathname() ?? "";
  return (
    <ul className="flex items-center gap-5 text-sm">
      {SECTIONS.map((section) => {
        const active =
          pathname === section.path || pathname.startsWith(`${section.path}/`);
        return (
          <li key={section.path}>
            <Link
              href={section.path}
              aria-current={active ? "page" : undefined}
              className={cn(
                "whitespace-nowrap transition-colors hover:text-text-primary",
                active ? "font-medium text-text-primary" : "text-text-tertiary",
              )}
            >
              {section.title}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
