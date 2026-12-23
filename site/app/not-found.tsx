import Link from "next/link";
import { SearchButton } from "@/components/SearchButton";
import { GUIDE_PATH, SECTIONS } from "@/lib/site";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-4 py-16">
        <div className="flex flex-col gap-2">
          <h1 className="font-analog text-3xl font-medium text-text-primary">
            That page is not in the guide
          </h1>
          <p className="text-text-secondary">
            The address may be mistyped, or the chapter was renamed. Search for
            the symptom you are trying to fix, or pick a section.
          </p>
        </div>
        <SearchButton />
        <ul className="flex flex-col border-t border-line-structure">
          {SECTIONS.map((section) => (
            <li key={section.path} className="border-b border-line-structure">
              <Link
                href={section.path}
                className="flex min-h-11 items-center justify-between text-text-primary hover:text-[var(--accent-ink)]"
              >
                {section.title}
                <span aria-hidden className="font-mono text-xs text-text-tertiary">
                  {section.path}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href={`${GUIDE_PATH}/15-troubleshooting`}
          className="text-sm text-text-links underline underline-offset-4"
        >
          Something is broken? Go to troubleshooting
        </Link>
    </main>
  );
}
