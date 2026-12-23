"use client";

import Link from "next/link";
import * as Tabs from "@radix-ui/react-tabs";
import { ArrowRight } from "lucide-react";
import { chapterForHref, guideData } from "@/lib/guide-data";
import { Panel, tabListClass, tabTriggerClass } from "./Panel";

/**
 * "Where do we start?" from the playbook README: pick who you are, get the
 * chapters to read, in order, with how long each takes.
 */
export function PathPicker() {
  const paths = guideData.paths;
  return (
    <Panel>
      <Tabs.Root defaultValue={paths[0].label}>
        <Tabs.List aria-label="If you are…" className={tabListClass}>
          {paths.map((path) => (
            <Tabs.Trigger
              key={path.label}
              value={path.label}
              className={tabTriggerClass}
            >
              {path.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {paths.map((path) => {
          const steps = path.steps.map((step) => ({
            ...step,
            chapter: chapterForHref(step.href),
          }));
          const minutes = steps.reduce(
            (sum, step) => sum + (step.chapter?.minutes ?? 0),
            0,
          );
          return (
            <Tabs.Content key={path.label} value={path.label}>
              <ol>
                {steps.map((step, i) => (
                  <li
                    key={step.href}
                    className="border-b border-line-structure last:border-b-0"
                  >
                    <Link
                      href={step.href}
                      className="group flex items-start gap-4 px-4 py-3.5 transition-colors hover:bg-[var(--surface-table-head)]"
                    >
                      <span className="mt-0.5 font-mono text-xs text-text-tertiary">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="flex-1">
                        <span className="block font-medium text-text-primary">
                          {step.chapter?.title ?? step.label}
                        </span>
                        {step.chapter?.description && (
                          <span className="mt-0.5 block text-text-secondary">
                            {step.chapter.description}
                          </span>
                        )}
                      </span>
                      {step.chapter && (
                        <span className="mt-0.5 shrink-0 font-mono text-xs text-text-tertiary">
                          {step.chapter.minutes} min
                        </span>
                      )}
                      <ArrowRight className="mt-0.5 size-4 shrink-0 text-text-tertiary transition-transform group-hover:translate-x-0.5 group-hover:text-text-primary" />
                    </Link>
                  </li>
                ))}
              </ol>
              <p className="border-t border-line-structure bg-surface-bg px-4 py-2 font-mono text-xs text-text-tertiary">
                {steps.length} {steps.length === 1 ? "chapter" : "chapters"} ·
                about {minutes} min
              </p>
            </Tabs.Content>
          );
        })}
      </Tabs.Root>
    </Panel>
  );
}
