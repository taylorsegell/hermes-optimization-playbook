"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { guideData, type InlineToken } from "@/lib/guide-data";
import { Panel } from "./Panel";

/**
 * Front door to chapter 15: type a symptom, get the confirmed fix with
 * commands you can copy. Every entry is read from the chapter's own tables by
 * scripts/sync-guide.mjs, so nothing here can drift from the playbook.
 */
export function FixFinder() {
  const { groups, chapterHref } = guideData.fixes;
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);
  const [copied, setCopied] = useState<{ text: string; ok: boolean } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const copy = async (text: string) => {
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = false;
    }
    setCopied({ text, ok });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1400);
  };

  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = useMemo(
    () =>
      groups
        .filter((g) => !group || g.name === group)
        .map((g) => ({
          ...g,
          items: g.items.filter((item) => terms.every((t) => item.text.includes(t))),
        }))
        .filter((g) => g.items.length > 0),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [groups, group, query],
  );
  const count = shown.reduce((sum, g) => sum + g.items.length, 0);

  const inline = (tokens: InlineToken[], copyable: boolean) =>
    tokens.map((token, i) => {
      if (token.t === "code") {
        if (!copyable) return <code key={i}>{token.v}</code>;
        const state = copied?.text === token.v ? copied : null;
        return (
          <button
            key={i}
            type="button"
            className="fix-code"
            data-copied={state ? (state.ok ? "yes" : "failed") : undefined}
            aria-label={`Copy ${token.v}`}
            title="Copy"
            onClick={() => void copy(token.v)}
          >
            <code>{token.v}</code>
          </button>
        );
      }
      if (token.t === "strong") {
        return (
          <strong key={i} className="font-medium text-text-primary">
            {inline(token.c, copyable)}
          </strong>
        );
      }
      if (token.t === "link") {
        const external = /^https?:/.test(token.href);
        return (
          <Link
            key={i}
            href={token.href}
            className="text-accent-ink underline decoration-line-cta underline-offset-2 hover:decoration-current"
            {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
          >
            {inline(token.c, false)}
          </Link>
        );
      }
      return <span key={i}>{token.v}</span>;
    });

  return (
    <Panel className="fix-finder">
      <div className="border-b border-line-structure p-4">
        <label className="relative block">
          <span className="sr-only">Describe the problem</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-tertiary"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Describe the problem"
            autoComplete="off"
            spellCheck={false}
            className="h-11 w-full rounded-sm border border-line-cta bg-surface-bg pl-9 pr-3 text-[15px] text-text-primary placeholder:text-text-tertiary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-brand)]"
          />
        </label>
        <div className="fix-chips mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Area">
          {[null, ...groups.map((g) => g.name)].map((name) => (
            <button
              key={name ?? "all"}
              type="button"
              aria-pressed={group === name}
              onClick={() => setGroup(name)}
              className="fix-chip"
            >
              {name ?? "Everything"}
            </button>
          ))}
        </div>
      </div>

      <p role="status" className="border-b border-line-structure bg-surface-bg px-4 py-2 text-xs text-text-tertiary">
        {count === 0
          ? "Nothing matches."
          : `${count} ${count === 1 ? "entry" : "entries"}${terms.length || group ? " match" + (count === 1 ? "es" : "") : ""}`}
        <span className="sr-only">
          {copied ? (copied.ok ? ` Copied ${copied.text}` : " Copy failed") : ""}
        </span>
      </p>

      {count === 0 && (
        <div className="px-4 py-8 text-text-secondary">
          <p className="font-medium text-text-primary">No confirmed fix matches that.</p>
          <p className="mt-1">
            Try one word from the error message, or work through{" "}
            <Link
              href={`${chapterHref}#the-diagnostic-ladder`}
              className="text-accent-ink underline underline-offset-2"
            >
              the diagnostic ladder
            </Link>
            .
          </p>
        </div>
      )}

      {shown.map((g) => (
        <section key={g.name} aria-labelledby={`fix-${g.anchor}`}>
          <h2
            id={`fix-${g.anchor}`}
            className="flex items-baseline justify-between gap-4 border-b border-line-structure bg-surface-bg px-4 py-2 text-[13px] font-medium text-text-primary"
          >
            {g.name}
            <Link
              href={`${chapterHref}#${g.anchor}`}
              className="shrink-0 text-xs font-normal text-text-tertiary hover:text-text-primary"
            >
              In chapter 15
            </Link>
          </h2>
          <ul>
            {g.items.map((item, i) => (
              <li key={i} className="border-b border-line-structure px-4 py-4 last:border-b-0">
                <h3 className="text-[15px] font-medium leading-6 text-text-primary">
                  {inline(item.symptom, false)}
                </h3>
                <dl className="mt-2 grid gap-2.5 leading-6">
                  {item.cause && (
                    <div>
                      <dt className="text-xs text-text-tertiary">Cause</dt>
                      <dd>{inline(item.cause, false)}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-xs text-text-tertiary">{item.fix ? "Fix" : "Status"}</dt>
                    <dd>
                      {item.fix
                        ? inline(item.fix, true)
                        : "No confirmed fix yet. Check the issue before spending time on it."}
                    </dd>
                  </div>
                  {item.source && (
                    <div>
                      <dt className="text-xs text-text-tertiary">Source</dt>
                      <dd className="text-[13px]">{inline(item.source, false)}</dd>
                    </div>
                  )}
                </dl>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Panel>
  );
}
