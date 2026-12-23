"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { CornerBox } from "./corner-box";

/**
 * Table used in guide prose. On top of the plain table it:
 * - labels every cell with its column heading at render time, so tables with
 *   three or more columns stack into labelled rows on phones (see "Guide
 *   tables" in src/overrides.css);
 * - makes inline code in cells copyable by click, or by keyboard with one Tab
 *   stop per table (arrow keys move between snippets, Enter or Space copies);
 * - makes the scroll area keyboard reachable when the table overflows.
 */
type El = React.ReactElement<{ children?: React.ReactNode }>;
const elements = (children: React.ReactNode, type: string) =>
  React.Children.toArray(children).filter(
    (child): child is El => React.isValidElement(child) && child.type === type,
  );
const textOf = (node: React.ReactNode): string =>
  typeof node === "string" || typeof node === "number"
    ? String(node)
    : Array.isArray(node)
      ? node.map(textOf).join("")
      : React.isValidElement(node)
        ? textOf((node as El).props.children)
        : "";

/**
 * Puts each column heading on its cells as `data-label` during render, so the
 * stacked phone layout is in the first paint and anchor links land correctly.
 */
function withLabels(children: React.ReactNode): React.ReactNode {
  const head = elements(children, "thead")[0];
  const heads = head
    ? elements(elements(head.props.children, "tr")[0]?.props.children, "th").map(
        (th) => textOf(th.props.children).trim(),
      )
    : [];
  if (heads.length === 0) return children;
  return React.Children.map(children, (section) => {
    if (!React.isValidElement(section) || section.type !== "tbody") return section;
    const body = section as El;
    return React.cloneElement(
      body,
      undefined,
      React.Children.map(body.props.children, (row) => {
        if (!React.isValidElement(row) || row.type !== "tr") return row;
        let i = 0;
        const tr = row as El;
        return React.cloneElement(
          tr,
          undefined,
          React.Children.map(tr.props.children, (cell) => {
            if (!React.isValidElement(cell) || cell.type !== "td") return cell;
            const label = heads[i++];
            return label
              ? React.cloneElement(cell as React.ReactElement<Record<string, unknown>>, {
                  "data-label": label,
                })
              : cell;
          }),
        );
      }),
    );
  });
}

export function DocTable({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLTableElement>) {
  const wrap = React.useRef<HTMLDivElement>(null);
  const table = React.useRef<HTMLTableElement>(null);
  const [status, setStatus] = React.useState("");

  React.useEffect(() => {
    const el = table.current;
    const box = wrap.current;
    if (!el || !box) return;

    const heads = Array.from<Element>(el.querySelectorAll("thead th")).map(
      (th) => th.textContent?.trim() ?? "",
    );

    const codes = Array.from<HTMLElement>(el.querySelectorAll<HTMLElement>("td code")).filter(
      (code) => !code.closest("a"),
    );
    codes.forEach((code, i) => {
      code.dataset.copy = "";
      code.tabIndex = i === 0 ? 0 : -1;
      code.setAttribute("role", "button");
      code.setAttribute("aria-label", `Copy ${code.textContent ?? ""}`);
      code.title = "Copy";
    });

    const timers = new Map<HTMLElement, number>();
    const copy = async (code: HTMLElement) => {
      let ok = true;
      try {
        await navigator.clipboard.writeText(code.textContent ?? "");
      } catch {
        ok = false;
      }
      code.dataset.copied = ok ? "yes" : "failed";
      setStatus(ok ? `Copied ${code.textContent ?? ""}` : "Copy failed");
      window.clearTimeout(timers.get(code));
      timers.set(
        code,
        window.setTimeout(() => {
          delete code.dataset.copied;
          setStatus("");
        }, 1400),
      );
    };
    const target = (e: Event) =>
      e.target instanceof Element
        ? e.target.closest<HTMLElement>("code[data-copy]")
        : null;
    const onClick = (e: MouseEvent) => {
      const code = target(e);
      // Leave a drag-selection alone.
      if (code && window.getSelection()?.isCollapsed !== false) void copy(code);
    };
    const onKey = (e: KeyboardEvent) => {
      const code = target(e);
      if (!code || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        void copy(code);
        return;
      }
      const step =
        e.key === "ArrowDown" || e.key === "ArrowRight"
          ? 1
          : e.key === "ArrowUp" || e.key === "ArrowLeft"
            ? -1
            : 0;
      if (!step) return;
      const next = codes[codes.indexOf(code) + step];
      e.preventDefault();
      if (!next) return;
      code.tabIndex = -1;
      next.tabIndex = 0;
      next.focus();
    };
    el.addEventListener("click", onClick);
    el.addEventListener("keydown", onKey);

    const measure = () => {
      const overflows = box.scrollWidth > box.clientWidth + 1;
      if (overflows) {
        box.tabIndex = 0;
        box.setAttribute("role", "region");
        box.setAttribute(
          "aria-label",
          `Table: ${heads.join(", ")}. Scrolls sideways.`,
        );
      } else {
        box.removeAttribute("tabindex");
        box.removeAttribute("role");
        box.removeAttribute("aria-label");
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    measure();

    return () => {
      el.removeEventListener("click", onClick);
      el.removeEventListener("keydown", onKey);
      observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <CornerBox>
      <div ref={wrap} className="doc-table-scroll overflow-auto w-full">
        <table
          ref={table}
          className={cn(
            "doc-table my-0! w-full h-full text-sm caption-bottom border-none",
            className,
          )}
          {...props}
        >
          {withLabels(children)}
        </table>
      </div>
      <span role="status" aria-live="polite" className="sr-only">
        {status}
      </span>
    </CornerBox>
  );
}
