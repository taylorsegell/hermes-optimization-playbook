import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

/** Text wordmark. Swap for an SVG mark once the brand is designed. */
export function Logo({ wrapInLink = true }: { wrapInLink?: boolean }) {
  const mark = (
    <span className="font-analog text-[17px] font-medium tracking-tight text-text-primary">
      {SITE_NAME}
    </span>
  );
  if (!wrapInLink) return mark;
  return (
    <Link href="/" className="flex items-center shrink-0">
      {mark}
    </Link>
  );
}
