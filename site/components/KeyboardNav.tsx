"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { useSearchContext } from "fumadocs-ui/contexts/search";
import { Keyboard, Maximize2, Minimize2, PanelLeft, X } from "lucide-react";

/**
 * Keyboard-first navigation, following the Arkitect UI conventions
 * (`/` search, Cmd/Ctrl+Shift+\ sidebar, a `?` reference sheet).
 *
 * State lives on <html> as data attributes so CSS does the layout work
 * (see "Keyboard-first navigation" in src/overrides.css) and it survives
 * client-side navigation:
 *   data-kb-sidebar="closed"   sidebar hidden on guide pages
 *   data-kb-focus              focus mode: only the article is shown
 */

export type NavPage = { url: string; name: string };

type Action = "sidebar" | "focus" | "help";
const EVENT = "ho:keyboard";
const STORE_SIDEBAR = "ho:sidebar";
const STORE_FOCUS = "ho:focus";
const STORE_KEYS = "ho:keys";

/** Lets any button on the page trigger a keyboard action. */
export function runKeyboardAction(action: Action) {
  window.dispatchEvent(new CustomEvent<Action>(EVENT, { detail: action }));
}

const GO: Record<string, { href: string; label: string }> = {
  h: { href: "/", label: "Home" },
  i: { href: "/guide/00-introduction", label: "Introduction" },
  g: { href: "/guide", label: "Guide" },
  x: { href: "/fix", label: "Fix a problem" },
  c: { href: "/cheatsheet", label: "Cheat sheet" },
  b: { href: "/token-budget", label: "Token budget" },
  t: { href: "/templates", label: "Templates" },
  s: { href: "/skills", label: "Skills" },
};
const GO_HINT: [string, string][] = [
  ...Object.entries(GO).map(([k, v]): [string, string] => [k.toUpperCase(), v.label]),
  ["N", "Sidebar"],
];

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}

/** True when an arrow key already has a job: a widget, a selection, or a sideways scroller. */
function ownsArrows(e: KeyboardEvent) {
  if (e.shiftKey) return true;
  const selection = window.getSelection();
  if (selection && !selection.isCollapsed) return true;
  if (!(e.target instanceof Element)) return false;
  if (
    e.target.closest(
      '[role="tablist"], [role="slider"], [role="menu"], [role="listbox"], pre, #nd-sidebar, #nd-toc',
    )
  ) {
    return true;
  }
  for (let el: Element | null = e.target; el && el !== document.body; el = el.parentElement) {
    if (el.scrollWidth > el.clientWidth + 1) {
      const overflowX = getComputedStyle(el).overflowX;
      if (overflowX === "auto" || overflowX === "scroll") return true;
    }
  }
  return false;
}

const root = () => document.documentElement;
const onGuidePage = () => document.getElementById("nd-docs-layout") !== null;

export function KeyboardNav({ pages }: { pages: NavPage[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const { setOpenSearch } = useSearchContext();
  const [helpOpen, setHelpOpen] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [mac, setMac] = useState(true);
  const [status, setStatus] = useState("");
  const [pendingGo, setPendingGo] = useState(false);
  const goTimer = useRef<number | undefined>(undefined);
  // Single-key shortcuts can be turned off (WCAG 2.1.4).
  const [keysOn, setKeysOn] = useState(true);
  const returnFocus = useRef<HTMLElement | null>(null);

  const openHelp = useCallback(() => {
    returnFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setHelpOpen(true);
  }, []);

  const index = pages.findIndex((p) => p.url === pathname);
  const prev = index > 0 ? pages[index - 1] : undefined;
  const next = index >= 0 ? pages[index + 1] : undefined;

  const toggleSidebar = useCallback(() => {
    if (!onGuidePage()) return;
    const closing = root().dataset.kbSidebar !== "closed";
    if (closing) {
      // Don't leave focus on a link that is about to be hidden.
      if (document.activeElement?.closest("#nd-sidebar")) {
        document.getElementById("nd-page")?.focus();
      }
      root().dataset.kbSidebar = "closed";
    } else {
      delete root().dataset.kbSidebar;
    }
    localStorage.setItem(STORE_SIDEBAR, closing ? "closed" : "open");
    setStatus(closing ? "Sidebar hidden" : "Sidebar shown");
  }, []);

  const setFocus = useCallback((on: boolean) => {
    if (on && !onGuidePage()) return;
    if (on) {
      // The header, sidebar and contents list are about to be hidden.
      if (
        document.activeElement?.closest(
          ".docs-chrome > header, #nd-sidebar, #nd-toc, [data-toc-popover]",
        )
      ) {
        document.getElementById("nd-page")?.focus({ preventScroll: true });
      }
      root().dataset.kbFocus = "";
    } else delete root().dataset.kbFocus;
    sessionStorage.setItem(STORE_FOCUS, on ? "on" : "off");
    setFocusMode(on);
    setStatus(on ? "Focus mode on. Press Escape to leave." : "Focus mode off");
  }, []);

  const focusSidebar = useCallback(() => {
    if (!onGuidePage()) return;
    if (root().dataset.kbFocus !== undefined) setFocus(false);
    if (root().dataset.kbSidebar === "closed") toggleSidebar();
    const nav = document.getElementById("nd-sidebar");
    (
      nav?.querySelector<HTMLElement>('a[data-active="true"]') ??
      nav?.querySelector<HTMLElement>("a[href]")
    )?.focus();
  }, [setFocus, toggleSidebar]);

  // Restore saved state, and make the article a focus target.
  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
    if (localStorage.getItem(STORE_KEYS) === "off") setKeysOn(false);
    if (localStorage.getItem(STORE_SIDEBAR) === "closed") {
      root().dataset.kbSidebar = "closed";
    }
    if (sessionStorage.getItem(STORE_FOCUS) === "on" && onGuidePage()) {
      root().dataset.kbFocus = "";
      setFocusMode(true);
    }
  }, []);

  // Focus mode only exists on guide pages.
  useEffect(() => {
    const page = document.getElementById("nd-page");
    if (page && !page.hasAttribute("tabindex")) page.tabIndex = -1;
    if (!onGuidePage() && root().dataset.kbFocus !== undefined) {
      delete root().dataset.kbFocus;
      setFocusMode(false);
    }
  }, [pathname]);

  useEffect(() => {
    const onAction = (e: Event) => {
      const action = (e as CustomEvent<Action>).detail;
      if (action === "sidebar") toggleSidebar();
      if (action === "focus") setFocus(root().dataset.kbFocus === undefined);
      if (action === "help") openHelp();
    };
    window.addEventListener(EVENT, onAction);
    return () => window.removeEventListener(EVENT, onAction);
  }, [openHelp, setFocus, toggleSidebar]);

  useEffect(() => {
    const clearGo = () => {
      window.clearTimeout(goTimer.current);
      goTimer.current = undefined;
      setPendingGo(false);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;

      // Cmd/Ctrl+Shift+\ works everywhere, including inside fields.
      if (
        (e.metaKey || e.ctrlKey) &&
        e.shiftKey &&
        (e.code === "Backslash" || e.key === "\\" || e.key === "|")
      ) {
        e.preventDefault();
        toggleSidebar();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTyping(e.target)) return;
      // Dialogs and menus (search, this sheet, the mobile menu) keep their keys.
      if (document.querySelector('[role="dialog"], [role="menu"]')) return;

      const key = e.key;

      // Sidebar tree: arrows move between links, Escape returns to the article.
      const inSidebar =
        e.target instanceof Element && e.target.closest("#nd-sidebar");
      if (inSidebar) {
        const rows = Array.from(
          inSidebar.querySelectorAll<HTMLElement>("a[href], button"),
        ).filter((el) => el.offsetParent !== null);
        const at = rows.indexOf(document.activeElement as HTMLElement);
        const move = (to: number) => {
          e.preventDefault();
          rows[Math.max(0, Math.min(rows.length - 1, to))]?.focus();
        };
        if (key === "ArrowDown") return move(at + 1);
        if (key === "ArrowUp") return move(at - 1);
        if (key === "Home") return move(0);
        if (key === "End") return move(rows.length - 1);
        if (key === "Escape") {
          e.preventDefault();
          document.getElementById("nd-page")?.focus();
          return;
        }
      }

      if (!keysOn && key !== "Escape") return;

      // Second key of a "g" chord.
      if (goTimer.current !== undefined) {
        clearGo();
        const k = key.toLowerCase();
        if (k === "n") {
          e.preventDefault();
          focusSidebar();
          return;
        }
        const dest = GO[k];
        if (dest) {
          e.preventDefault();
          router.push(dest.href);
        }
        return;
      }

      if (e.repeat) return;

      switch (key) {
        case "/":
          e.preventDefault();
          setOpenSearch(true);
          return;
        case "?":
          e.preventDefault();
          openHelp();
          return;
        case "\\":
          e.preventDefault();
          toggleSidebar();
          return;
        case "f":
        case "F":
          if (!onGuidePage()) return;
          e.preventDefault();
          setFocus(root().dataset.kbFocus === undefined);
          return;
        case "Escape":
          if (root().dataset.kbFocus !== undefined) {
            e.preventDefault();
            setFocus(false);
          }
          return;
        case "g":
        case "G":
          e.preventDefault();
          setPendingGo(true);
          setStatus(`Go to: ${GO_HINT.map(([k, label]) => `${k} ${label}`).join(", ")}`);
          goTimer.current = window.setTimeout(clearGo, 1500);
          return;
        case "]":
        case "ArrowRight":
          if (key === "ArrowRight" && ownsArrows(e)) return;
          if (next) {
            e.preventDefault();
            router.push(next.url);
          }
          return;
        case "[":
        case "ArrowLeft":
          if (key === "ArrowLeft" && ownsArrows(e)) return;
          if (prev) {
            e.preventDefault();
            router.push(prev.url);
          }
          return;
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(goTimer.current);
      goTimer.current = undefined;
    };
  }, [focusSidebar, keysOn, next, openHelp, prev, router, setFocus, setOpenSearch, toggleSidebar]);

  const mod = mac ? "⌘" : "Ctrl";
  const groups: { title: string; rows: { keys: string[][]; label: string }[] }[] = [
    {
      title: "Anywhere",
      rows: [
        { keys: [["/"], [mod, "K"]], label: "Search the guide" },
        { keys: [["?"]], label: "Show this sheet" },
        { keys: [["G", "H"]], label: "Go to home" },
        { keys: [["G", "I"]], label: "Go to the introduction" },
        { keys: [["G", "G"]], label: "Go to the guide" },
        { keys: [["G", "X"]], label: "Go to fix a problem" },
        { keys: [["G", "C"]], label: "Go to the cheat sheet" },
        { keys: [["G", "B"]], label: "Go to the token budget" },
        { keys: [["G", "T"]], label: "Go to templates" },
        { keys: [["G", "S"]], label: "Go to skills" },
      ],
    },
    {
      title: "Reading",
      rows: [
        { keys: [["F"]], label: "Focus mode: only the article" },
        { keys: [["Esc"]], label: "Leave focus mode" },
        { keys: [["\\"], [mod, "⇧", "\\"]], label: "Show or hide the sidebar" },
        { keys: [["]"], ["→"]], label: "Next page" },
        { keys: [["["], ["←"]], label: "Previous page" },
      ],
    },
    {
      title: "Sidebar",
      rows: [
        { keys: [["G", "N"]], label: "Move to the sidebar" },
        { keys: [["↑"], ["↓"]], label: "Previous or next link" },
        { keys: [["Home"], ["End"]], label: "First or last link" },
        { keys: [["Esc"]], label: "Back to the article" },
      ],
    },
  ];

  return (
    <>
      <div aria-live="polite" role="status" className="sr-only">
        {status}
      </div>

      {pendingGo && (
        <div className="kb-chord">
          <span>
            <kbd>G</kbd> then
          </span>
          {GO_HINT.map(([k, label]) => (
            <span key={k}>
              <kbd>{k}</kbd>
              {label}
            </span>
          ))}
        </div>
      )}

      {focusMode && (
        <div className="kb-focus-bar">
          {prev && (
            <button type="button" onClick={() => router.push(prev.url)} title={prev.name}>
              <kbd>[</kbd>
              <span>Previous</span>
            </button>
          )}
          {next && (
            <button type="button" onClick={() => router.push(next.url)} title={next.name}>
              <span>Next</span>
              <kbd>]</kbd>
            </button>
          )}
          <button type="button" onClick={() => setFocus(false)}>
            <Minimize2 aria-hidden />
            <span>Leave focus mode</span>
            <kbd>Esc</kbd>
          </button>
        </div>
      )}

      <Dialog.Root open={helpOpen} onOpenChange={setHelpOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="kb-overlay" />
          <Dialog.Content
            className="kb-sheet"
            aria-describedby={undefined}
            onCloseAutoFocus={(e) => {
              // Opened by a key, so there is no trigger to return to.
              e.preventDefault();
              const el = returnFocus.current;
              (el && el.isConnected && el !== document.body
                ? el
                : document.getElementById("nd-page")
              )?.focus({ preventScroll: true });
            }}
          >
            <div className="kb-sheet-head">
              <Dialog.Title>Keyboard shortcuts</Dialog.Title>
              <Dialog.Close aria-label="Close">
                <X aria-hidden />
              </Dialog.Close>
            </div>
            <div className="kb-sheet-body">
              {groups.map((group) => (
                <section key={group.title}>
                  <h3>{group.title}</h3>
                  <dl>
                    {group.rows.map((row) => (
                      <div key={row.label}>
                        <dt>{row.label}</dt>
                        <dd>
                          {row.keys.map((combo, i) => (
                            <span key={i} className="kb-combo">
                              {combo.map((k, j) => (
                                <kbd key={j}>{k}</kbd>
                              ))}
                            </span>
                          ))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
            <div className="kb-sheet-foot">
              <span id="kb-keys-label">
                Single-key shortcuts
                {keysOn ? "" : " are off. Search and this sheet stay in the top bar."}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={keysOn}
                aria-labelledby="kb-keys-label"
                className="kb-switch"
                onClick={() => {
                  const on = !keysOn;
                  setKeysOn(on);
                  localStorage.setItem(STORE_KEYS, on ? "on" : "off");
                }}
              />
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

/** Nav-bar buttons for the same actions, so the shortcuts are discoverable. */
export function KeyboardControls() {
  const pathname = usePathname();
  const [guide, setGuide] = useState(false);
  const [state, setState] = useState({ focus: false, sidebar: true });
  useEffect(() => setGuide(onGuidePage()), [pathname]);
  useEffect(() => {
    const read = () =>
      setState({
        focus: root().dataset.kbFocus !== undefined,
        sidebar: root().dataset.kbSidebar !== "closed",
      });
    read();
    const observer = new MutationObserver(read);
    observer.observe(root(), {
      attributes: true,
      attributeFilter: ["data-kb-focus", "data-kb-sidebar"],
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="kb-controls">
      {guide && (
        <>
          <button
            type="button"
            onClick={() => runKeyboardAction("sidebar")}
            aria-label="Sidebar"
            aria-expanded={state.sidebar}
            aria-keyshortcuts="\ Meta+Shift+\ Control+Shift+\"
            title="Show or hide the sidebar ( \ )"
            className="kb-control kb-control-wide"
          >
            <PanelLeft aria-hidden />
          </button>
          <button
            type="button"
            onClick={() => runKeyboardAction("focus")}
            aria-label="Focus mode"
            aria-pressed={state.focus}
            aria-keyshortcuts="F"
            title="Focus mode ( F )"
            className="kb-control"
          >
            <Maximize2 aria-hidden />
          </button>
        </>
      )}
      <button
        type="button"
        onClick={() => runKeyboardAction("help")}
        aria-label="Keyboard shortcuts"
        aria-keyshortcuts="?"
        title="Keyboard shortcuts ( ? )"
        className="kb-control kb-control-wide"
      >
        <Keyboard aria-hidden />
      </button>
    </div>
  );
}
