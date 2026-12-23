import { cn } from "@/lib/utils";

/** Minimal site footer: attribution and independence notice. */
export function Footer({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        "border-t border-line-structure px-4 py-6 text-sm text-text-tertiary",
        className,
      )}
    >
      <p>
        Independent community guide to{" "}
        <a
          className="underline underline-offset-2 hover:text-text-secondary"
          href="https://github.com/NousResearch/hermes-agent"
        >
          Hermes Agent
        </a>
        . Not affiliated with Nous Research. MIT licensed.
      </p>
    </footer>
  );
}
