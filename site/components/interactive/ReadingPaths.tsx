"use client";

import {
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArkitectAccordion,
  ArkitectAccordionContent,
  ArkitectAccordionItem,
  ArkitectAccordionTrigger,
} from "@/components/arkitect/accordion";
import { ArkitectBadge } from "@/components/arkitect/badge";
import {
  ArkitectCardDescription,
  ArkitectCardTitle,
} from "@/components/arkitect/card";
import { arkitectMenuItem } from "@/components/arkitect/menu-item";
import tokens from "@/components/arkitect/tokens.module.css";
import { type InlineToken, chapterForHref, guideData } from "@/lib/guide-data";
import { cn } from "@/lib/utils";
import styles from "./ReadingPaths.module.css";

/** How many of a chapter's areas a one-chapter path lists. */
const SECTIONS = 4;

const plain = (tokens: InlineToken[]): string =>
  tokens.map((token) => ("v" in token ? token.v : plain(token.c))).join("");

const paths = guideData.paths.map((path) => {
  const steps = path.steps.map((step) => ({
    ...step,
    chapter: chapterForHref(step.href),
  }));
  return {
    label: path.label,
    steps,
    // A path that is only the troubleshooting chapter also opens onto that
    // chapter's first areas, so the reader can go straight to their symptom.
    sections:
      steps.length === 1 && steps[0].href === guideData.fixes.chapterHref
        ? guideData.fixes.groups.slice(0, SECTIONS).map((group) => ({
            name: group.name,
            href: `${guideData.fixes.chapterHref}#${group.anchor}`,
            example: plain(group.items[0]?.symptom ?? []),
            count: group.items.length,
          }))
        : [],
    minutes: steps.reduce((sum, s) => sum + (s.chapter?.minutes ?? 0), 0),
  };
});

/**
 * The section pins while its answers play only where one open answer fits
 * under the nav and the reader has not asked for less motion. Everywhere else
 * (phones, short windows) the answers are hand-operated.
 */
const PINNED =
  "(min-width: 768px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)";

/** How far past a boundary the scroll must travel before the answer changes. */
const SLACK = 0.08;
/** Gap kept between the nav and the pinned block, and below it. */
const MARGIN = 32;

const navHeight = () =>
  parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue(
      "--lf-nav-primary-height",
    ),
  ) || 60;

/**
 * "Where do we start?": the four personas as answers to the heading, one
 * always open. On a large screen the section pins and each answer opens in
 * turn as the reader scrolls; choosing one jumps the scroll to its place.
 */
export function ReadingPaths({ heading }: { heading?: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const run = useRef<HTMLDivElement>(null);
  const index = useRef(0);
  /** A persona picked by hand, held until the scroll arrives at its place. */
  const target = useRef<number | null>(null);
  const [open, setOpen] = useState(paths[0].label);
  const [driven, setDriven] = useState(false);

  useEffect(() => {
    const outer = track.current;
    const spacer = run.current;
    if (!outer || !spacer) return;
    const pinned = window.matchMedia(PINNED);
    let raf = 0;

    const measure = () => {
      raf = 0;
      if (!pinned.matches) return;
      // Keyboard focus inside means the reader is driving.
      if (target.current === null && outer.querySelector(":focus-visible")) return;
      const range = spacer.offsetHeight;
      if (range === 0) return;
      const scrolled = navHeight() + MARGIN - outer.getBoundingClientRect().top;
      const at = Math.min(Math.max(scrolled / range, 0), 1) * paths.length;
      const here = Math.min(Math.max(Math.floor(at), 0), paths.length - 1);
      if (target.current !== null) {
        if (here === target.current) target.current = null;
        return;
      }
      const now = index.current;
      if (at >= now - SLACK && at < now + 1 + SLACK) return;
      if (here === now) return;
      index.current = here;
      setDriven(true);
      setOpen(paths[here].label);
    };
    const queue = () => {
      raf ||= requestAnimationFrame(measure);
    };

    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  // Place the pinned block for the open answer. Taller than the screen: slide
  // it up under the nav by just enough to show the answer whole, never past
  // its heading.
  useLayoutEffect(() => {
    const block = pin.current;
    const inner = stack.current;
    if (!block || !inner) return;
    const place = () => {
      const triggers = [
        ...inner.querySelectorAll<HTMLElement>('[data-slot="accordion-item"]'),
      ];
      const at = paths.findIndex((path) => path.label === open);
      const content = triggers[at]?.querySelector<HTMLElement>(
        '[data-slot="accordion-content"]',
      );
      const headers = triggers.map(
        (item) => item.querySelector("h3")?.offsetHeight ?? 0,
      );
      const above =
        inner.offsetTop + headers.slice(0, at).reduce((sum, h) => sum + h + 1, 0);
      const full =
        inner.offsetTop +
        headers.reduce((sum, h) => sum + h + 1, 0) +
        (content?.scrollHeight ?? 0);
      const room = window.innerHeight - navHeight() - MARGIN * 2;
      // Shorter than the screen: sit in the middle of it, so the spare room
      // is shared above and below instead of pooling under the last answer.
      const shift =
        full > room ? Math.min(full - room, above) : -(room - full) / 2;
      block.style.setProperty("--shift", `${Math.round(shift)}px`);
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [open]);

  const choose = (value: string) => {
    if (!value) return;
    const at = paths.findIndex((path) => path.label === value);
    const outer = track.current;
    const spacer = run.current;
    const trigger = stack.current?.querySelectorAll<HTMLElement>(
      '[data-slot="accordion-trigger"]',
    )[at];
    index.current = at;
    setDriven(false);
    setOpen(value);
    if (!outer || !spacer || !trigger) return;

    if (window.matchMedia(PINNED).matches) {
      // Move the scroll to this answer's place, so scroll and answer agree.
      target.current = at;
      const start =
        outer.getBoundingClientRect().top + window.scrollY - navHeight() - MARGIN;
      window.scrollTo({
        top: start + ((at + 0.5) / paths.length) * spacer.offsetHeight,
        behavior: "smooth",
      });
      return;
    }

    // Hand-operated: the answer above collapses, so hold the tapped row
    // where the finger left it while the heights settle.
    const held = trigger.getBoundingClientRect().top;
    const until = performance.now() + 420;
    const hold = () => {
      const drift = trigger.getBoundingClientRect().top - held;
      if (Math.abs(drift) >= 1) window.scrollBy(0, drift);
      if (performance.now() < until) requestAnimationFrame(hold);
    };
    requestAnimationFrame(hold);
  };

  return (
    <div
      ref={track}
      className={cn(tokens.scope, styles.track, driven && styles.driven)}
      style={{ "--answers": paths.length } as CSSProperties}
    >
      <div ref={pin} className={styles.pin}>
        {heading}
        <div ref={stack} className={styles.stack}>
        <ArkitectAccordion type="single" value={open} onValueChange={choose}>
          {paths.map((path) => (
            <ArkitectAccordionItem
              key={path.label}
              value={path.label}
              className="px-0"
            >
              <ArkitectAccordionTrigger className="group items-center px-4 py-5 text-[color:var(--arkitect-text-muted)] hover:bg-[var(--arkitect-surface-hover)] hover:text-[color:var(--arkitect-text)] focus-visible:-outline-offset-2! data-[state=open]:text-[color:var(--arkitect-text)] data-[state=open]:hover:bg-transparent sm:px-6">
                <span className="flex min-w-0 flex-1 flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                  <span className="text-balance font-analog text-xl font-medium leading-tight tracking-[-0.02em] sm:text-2xl">
                    {path.label}
                  </span>
                  <span className="sr-only">, </span>
                  <ArkitectBadge
                    variant={path.label === open ? "accent" : "outline"}
                  >
                    {path.steps.length}{" "}
                    {path.steps.length === 1 ? "chapter" : "chapters"} · about{" "}
                    {path.minutes} min
                  </ArkitectBadge>
                </span>
              </ArkitectAccordionTrigger>
              <ArkitectAccordionContent className="px-1 pb-4 sm:px-3">
                <ol>
                  {path.steps.map((step, i) => (
                    <li
                      key={step.href}
                      className={styles.step}
                      style={{ "--i": i } as CSSProperties}
                    >
                      <Link
                        href={step.href}
                        className={cn(
                          arkitectMenuItem,
                          "grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[1.75rem_minmax(0,1fr)_auto] py-3 focus-visible:-outline-offset-2! sm:gap-x-4",
                        )}
                      >
                        <span className="font-mono text-xs leading-[1.375rem] text-[color:var(--arkitect-text-muted)]">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0">
                          <ArkitectCardTitle as="h4">
                            {step.chapter?.title ?? step.label}
                          </ArkitectCardTitle>
                          {step.chapter?.description && (
                            <ArkitectCardDescription className="mt-1 max-w-[68ch] text-pretty">
                              {step.chapter.description}
                            </ArkitectCardDescription>
                          )}
                        </div>
                        {step.chapter && (
                          <ArkitectBadge className="mt-0.5 self-start max-sm:col-start-2 max-sm:row-start-2 max-sm:mt-2 max-sm:justify-self-start">
                            {step.chapter.minutes} min
                          </ArkitectBadge>
                        )}
                      </Link>
                    </li>
                  ))}
                  {path.sections.map((section, i) => (
                    <li
                      key={section.href}
                      className={styles.step}
                      style={{ "--i": path.steps.length + i } as CSSProperties}
                    >
                      <Link
                        href={section.href}
                        className={cn(
                          arkitectMenuItem,
                          "grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[1.75rem_minmax(0,1fr)_auto] py-2.5 focus-visible:-outline-offset-2! sm:gap-x-4",
                        )}
                      >
                        <span aria-hidden />
                        <div className="min-w-0">
                          <ArkitectCardTitle as="h4" className="text-sm">
                            {section.name}
                          </ArkitectCardTitle>
                          {section.example && (
                            <ArkitectCardDescription className="mt-0.5 max-w-[68ch] truncate">
                              Such as: {section.example}
                            </ArkitectCardDescription>
                          )}
                        </div>
                        <ArkitectBadge className="mt-0.5 self-start max-sm:col-start-2 max-sm:row-start-2 max-sm:mt-2 max-sm:justify-self-start">
                          {section.count} {section.count === 1 ? "fix" : "fixes"}
                        </ArkitectBadge>
                      </Link>
                    </li>
                  ))}
                </ol>
              </ArkitectAccordionContent>
            </ArkitectAccordionItem>
          ))}
        </ArkitectAccordion>
        </div>
      </div>
      <div ref={run} aria-hidden className={styles.run} />
    </div>
  );
}
