import { Logo } from "@/components/Logo";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { SectionLinks } from "@/components/layout/SectionLinks";
import { SearchButton } from "@/components/SearchButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { KeyboardControls } from "@/components/KeyboardNav";
import { cn } from "@/lib/utils";

const cornersStyle = cn(
  "flex items-stretch flex-1 bg-line-structure p-px py-0",
);
const contentStyle = cn(
  "flex items-center w-full bg-surface-1 md:rounded-sm pl-3 pr-2.5 py-3",
);

export function NavbarDocs({ skipTo = "#nd-page" }: { skipTo?: string }) {
  return (
    <header
      // The bar's fill carries on above it: iOS Safari draws the page under
      // the status bar, and scrolled text would otherwise show through there.
      className="sticky z-50 isolate h-[var(--lf-nav-primary-height)] bg-surface-1 before:absolute before:inset-x-0 before:bottom-full before:h-32 before:bg-surface-1"
      style={{ top: "var(--fd-banner-height, 0px)" }}
    >
      <a href={skipTo} className="skip-link">
        Skip to content
      </a>
      <nav className="flex mx-auto h-full border-b max-w-380 border-line-structure">
        <div
          className={cn(
            cornersStyle,
            "pr-0 lg:max-w-[240px] lg:pr-px lg:shrink-0",
          )}
        >
          <div className={cn(contentStyle, "rounded-r-none lg:rounded-r-sm")}>
            <Logo />
          </div>
        </div>
        <div
          className={cn(cornersStyle, "hidden relative px-0 min-w-0 lg:flex")}
        >
          <div className="flex flex-1 gap-6 px-4 py-3 lg:rounded-sm items-center justify-between bg-surface-1">
            <SectionLinks />
            <SearchButton className="max-w-xs" />
          </div>
        </div>
        <div
          className={cn(
            cornersStyle,
            "flex-1 justify-end pr-px pl-0 lg:justify-center lg:max-w-[240px] lg:pl-px lg:shrink-0",
          )}
        >
          <div
            className={cn(
              contentStyle,
              "justify-end gap-2 rounded-l-none lg:rounded-l-sm",
            )}
          >
            <SearchButton compact className="lg:hidden" />
            <KeyboardControls />
            <ThemeToggle />
            <MobileMenu />
          </div>
        </div>
      </nav>
    </header>
  );
}
