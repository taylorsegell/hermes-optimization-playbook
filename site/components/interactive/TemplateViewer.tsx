"use client";

import { useState } from "react";
import Link from "next/link";
import * as Tabs from "@radix-ui/react-tabs";
import { Check, Copy, Download } from "lucide-react";
import { guideData } from "@/lib/guide-data";
import { cn } from "@/lib/utils";
import { Panel, tabListClass, tabTriggerClass } from "./Panel";

const actionClass =
  "inline-flex items-center gap-1.5 rounded-sm border border-[var(--line-control)] bg-[var(--surface-table)] px-2.5 py-1 pointer-coarse:min-h-11 pointer-coarse:px-3.5 pointer-coarse:text-sm text-xs text-text-secondary transition-colors hover:text-text-primary";

/** Splits a YAML line into its code and its comment, ignoring `#` in quotes. */
function splitComment(line: string): [string, string] {
  const match = line.match(/^((?:[^'"#]|'[^']*'|"[^"]*")*?)((?:^|(?<=\s))#.*)$/);
  return match ? [match[1], match[2]] : [line, ""];
}

function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button
      type="button"
      className={actionClass}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setState("copied");
        } catch {
          // No clipboard access (permissions, insecure origin): say so.
          setState("failed");
        }
        setTimeout(() => setState("idle"), 2500);
      }}
    >
      {state === "copied" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      <span aria-live="polite">
        {state === "copied"
          ? "Copied"
          : state === "failed"
            ? "Couldn\u2019t copy: use Download"
            : "Copy"}
      </span>
    </button>
  );
}

/** The playbook's config templates, side by side, ready to copy or download. */
export function TemplateViewer() {
  const templates = guideData.templates;
  return (
    <Panel>
      <Tabs.Root defaultValue={templates[0].name}>
        <Tabs.List aria-label="Config template" className={cn(tabListClass, "panel-tabs-grid")}>
          {templates.map((template) => (
            <Tabs.Trigger
              key={template.name}
              value={template.name}
              className={cn(tabTriggerClass, "font-mono text-xs")}
            >
              {template.file}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {templates.map((template) => (
          <Tabs.Content key={template.name} value={template.name}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line-structure px-4 py-3">
              <p className="min-w-0 flex-1 basis-64 text-text-secondary">
                <span className="font-medium text-text-primary">
                  {template.description}
                </span>
                {template.chapter && (
                  <>
                    {" "}
                    Explained in{" "}
                    <Link
                      href={template.chapter.href}
                      className="underline underline-offset-2 hover:text-text-primary"
                    >
                      {template.chapter.title}
                    </Link>
                    .
                  </>
                )}
              </p>
              <div className="flex gap-2">
                <CopyButton text={template.yaml} />
                <a href={template.download} download className={actionClass}>
                  <Download className="size-3.5" />
                  Download
                </a>
              </div>
            </div>
            <pre
              tabIndex={0}
              className="max-h-[28rem] overflow-auto bg-surface-bg p-4 font-mono text-xs leading-relaxed text-text-primary"
            >
              {template.yaml.split("\n").map((line, i) => {
                const [code, comment] = splitComment(line);
                return (
                  <span key={i} className="block min-h-[1lh]">
                    {code}
                    {comment && (
                      <span className="text-text-tertiary">{comment}</span>
                    )}
                  </span>
                );
              })}
            </pre>
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </Panel>
  );
}
