"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { InlineMarkdown } from "@/components/InlineMarkdown";
import { chapterForHref, guideData } from "@/lib/guide-data";
import { cn } from "@/lib/utils";

const COUNT = guideData.changes.length;
/** Degrees between ranks on a half dial, with half a step free at each end. */
const STEP = 180 / COUNT;
const angleOf = (i: number) => (i + 0.5) * STEP - 90;

const SWING =
  "transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none";

/** Half dial graduated in ranks. Its needle points at the change being read. */
function Dial({ active }: { active: number }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 320 196"
      className="w-full overflow-visible"
      fill="none"
    >
      <path d="M10 160a150 150 0 0 1 300 0" stroke="var(--line-control)" />
      <path d="M0 160h320" stroke="var(--line-frame)" />
      {/* Four fine graduations between each pair of ranks. */}
      {Array.from({ length: (COUNT - 1) * 5 + 1 }, (_, t) => {
        const major = t % 5 === 0;
        return (
          <path
            key={t}
            d={major ? "M160 10v16" : "M160 10v7"}
            stroke={major ? "var(--text-primary)" : "var(--line-control)"}
            transform={`rotate(${angleOf(t / 5)} 160 160)`}
          />
        );
      })}
      {guideData.changes.map((change, i) => {
        const a = (angleOf(i) * Math.PI) / 180;
        return (
          <text
            key={change.title}
            x={(160 + Math.sin(a) * 113).toFixed(2)}
            y={(160 - Math.cos(a) * 113).toFixed(2)}
            textAnchor="middle"
            dominantBaseline="central"
            className={cn(
              "font-mono text-[13px]",
              i === active
                ? "fill-[var(--text-primary)] font-medium"
                : "fill-[var(--text-tertiary)]",
            )}
          >
            {i + 1}
          </text>
        );
      })}
      {/* Needle, with a fletched tail for the messenger. */}
      <g
        className={SWING}
        style={{
          transform: `rotate(${angleOf(active)}deg)`,
          transformOrigin: "160px 160px",
        }}
      >
        <path d="M160 60l3 100h-6z" fill="var(--accent-brand)" />
        <path
          d="M160 160v26M160 170l-7 7M160 170l7 7M160 176l-7 7M160 176l7 7M160 182l-7 7M160 182l7 7"
          stroke="var(--accent-brand)"
          strokeWidth="1.5"
        />
      </g>
      <rect
        x="154"
        y="154"
        width="12"
        height="12"
        rx="2"
        fill="var(--surface-1)"
        stroke="var(--text-primary)"
      />
    </svg>
  );
}

/** The same scale laid flat, for widths with no room beside the list. */
function Scale({ active }: { active: number }) {
  return (
    // The marker's full-width track slides sideways, so clip it to the scale.
    <div aria-hidden className="relative overflow-x-clip">
      <div
        className="grid font-mono text-xs"
        style={{ gridTemplateColumns: `repeat(${COUNT}, minmax(0, 1fr))` }}
      >
        {guideData.changes.map((change, i) => (
          <span
            key={change.title}
            className={cn(
              "flex flex-col items-center gap-1.5",
              i === active
                ? "font-medium text-text-primary"
                : "text-text-tertiary",
            )}
          >
            {i + 1}
            <span className="h-2 w-px bg-[var(--line-control)]" />
          </span>
        ))}
      </div>
      <div
        className={cn("absolute inset-x-0 bottom-0", SWING)}
        style={{ transform: `translateX(${(active * 100) / COUNT}%)` }}
      >
        <span
          className="block h-3 w-[3px] -translate-x-1/2 bg-[var(--accent-brand)]"
          style={{ marginLeft: `${50 / COUNT}%` }}
        />
      </div>
    </div>
  );
}

/** "Top 10" section, bolder direction: the title's needle, made literal. */
export function TopTen() {
  const list = useRef<HTMLOListElement>(null);
  const [reading, setReading] = useState(0);
  const [pointed, setPointed] = useState<number | null>(null);
  const active = pointed ?? reading;

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const ol = list.current;
      if (!ol) return;
      const { top, height } = ol.getBoundingClientRect();
      const vh = window.innerHeight;
      // The reading line drifts from 30% to 70% of the screen as the list
      // passes, so the first and last changes both get their turn.
      const travel = Math.max(height - vh * 0.4, 1);
      // Where the page itself runs out, settle on the nearest end.
      const { scrollHeight } = document.documentElement;
      const room = scrollHeight - vh;
      const progress =
        room > 0 && window.scrollY <= 1
          ? 0
          : room > 0 && window.scrollY >= room - 1
            ? 1
            : Math.min(Math.max((vh * 0.3 - top) / travel, 0), 1);
      const line = top + progress * height;
      const items = Array.from<Element>(ol.children);
      const hit = items.findIndex(
        (li) => li.getBoundingClientRect().bottom > line + 0.5,
      );
      setReading(hit === -1 ? items.length - 1 : hit);
    };
    const queue = () => {
      frame ||= requestAnimationFrame(measure);
    };
    queue();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, []);

  return (
    <section
      id="changes"
      aria-labelledby="changes-title"
      className="scroll-mt-20 border-t border-line-structure px-4 py-14 sm:px-8 sm:py-20 lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-x-16"
    >
      <div className="lg:sticky lg:top-[calc(var(--lf-nav-primary-height,64px)+40px)] lg:self-start">
        <div className="mb-8 flex max-w-2xl flex-col gap-3 lg:mb-12">
          <p className="eyebrow font-mono text-xs uppercase tracking-wider text-text-tertiary">
            Top 10
          </p>
          <h2
            id="changes-title"
            className="text-balance font-analog text-2xl font-medium tracking-tight text-text-primary sm:text-3xl"
          >
            The changes that actually move the needle
          </h2>
        </div>
        <div className="hidden lg:block">
          <Dial active={active} />
        </div>
      </div>

      <div className="sticky top-[var(--lf-nav-primary-height,64px)] z-[2] -mx-4 border-y border-line-structure bg-surface-1 px-4 pt-3 sm:-mx-8 sm:px-8 lg:hidden">
        <Scale active={active} />
      </div>

      <ol ref={list} onPointerLeave={() => setPointed(null)}>
        {guideData.changes.map((change, i) => (
          <li
            key={change.title}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") setPointed(i);
            }}
            onFocus={() => setPointed(i)}
            onBlur={() => setPointed(null)}
            className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 border-b border-[var(--line-table-divider)] py-7 last:border-b-0 sm:grid-cols-[3.5rem_minmax(0,1fr)] lg:first:pt-0"
          >
            <span
              className={cn(
                "font-analog text-2xl font-medium leading-8 tabular-nums transition-colors duration-300 motion-reduce:transition-none sm:text-3xl",
                i === active
                  ? "text-[var(--accent-ink)]"
                  : "text-text-tertiary",
              )}
            >
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-col gap-2">
              <p
                className={cn(
                  "text-balance font-analog text-xl font-medium leading-8 tracking-tight transition-colors duration-300 motion-reduce:transition-none sm:text-2xl",
                  i === active ? "text-text-primary" : "text-text-secondary",
                )}
              >
                {change.title}
              </p>
              <p className="max-w-[60ch] text-pretty text-text-secondary">
                <InlineMarkdown text={change.body} />
              </p>
              <p className="flex flex-wrap gap-x-4 font-mono text-xs pointer-coarse:-my-2">
                {change.refs.map((ref) => (
                  <Link
                    key={ref.href}
                    href={ref.href}
                    className="inline-flex min-h-6 pointer-coarse:min-h-11 scroll-mt-32 items-center text-text-tertiary underline underline-offset-2 hover:text-text-primary"
                  >
                    {ref.label} · {chapterForHref(ref.href)?.title.split(":")[0] ?? "Chapter"}
                  </Link>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
