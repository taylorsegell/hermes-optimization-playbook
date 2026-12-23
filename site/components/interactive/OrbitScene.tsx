"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * The landing hero's picture: the Hermes bust with a ring of curved panels
 * turning around it. Each panel is cut into thin vertical strips placed on a
 * cylinder, so it bends. The scene is a fixed 1200x680 stage scaled to the
 * container; everything in it repeats facts shown as text elsewhere on the
 * page, so it is exposed to assistive tech as one image.
 */

export type OrbitPanel =
  | { kind: "chapter"; number: number; title: string; minutes: number }
  | { kind: "stat"; value: string; label: string; accent?: boolean }
  | { kind: "code"; text: string }
  | { kind: "blank" };

export type OrbitCard = { value: string; label: string }[];

const STAGE_W = 1200;
const STAGE_H = 680;
const R = 340;
const MAX_STEP = 4.5;
const RAD = Math.PI / 180;

// [angle, arc, y, height] for each slot on the ring, front slots first.
const SLOTS: [number, number, number, number][] = [
  [-20, 34, -30, 78],
  [-4, 32, 60, 72],
  [46, 38, 12, 74],
  [-46, 26, 52, 78],
  [42, 30, 98, 70],
  [-104, 26, -30, 78],
  [112, 24, -28, 78],
  [-106, 24, 62, 72],
  [-132, 16, 30, 76],
  [116, 26, 78, 70],
  [150, 26, -30, 78],
  [178, 28, 46, 74],
  [-152, 22, -28, 84],
  [-176, 18, 98, 50],
];

const px = (n: number) => `${n.toFixed(2)}px`;

function Face({ panel }: { panel: OrbitPanel }) {
  if (panel.kind === "chapter") {
    return (
      <span className="orbit-face orbit-face-chapter">
        <span className="orbit-num">{String(panel.number).padStart(2, "0")}</span>
        <span className="orbit-text">
          <b>{panel.title}</b>
          <small>{panel.minutes} min read</small>
        </span>
      </span>
    );
  }
  if (panel.kind === "stat") {
    return (
      <span className="orbit-face orbit-face-stat" data-accent={panel.accent || undefined}>
        <b>{panel.value}</b>
        <small>{panel.label}</small>
      </span>
    );
  }
  if (panel.kind === "code") {
    return (
      <span className="orbit-face orbit-face-code">
        <i aria-hidden>$</i>
        {panel.text}
      </span>
    );
  }
  return <span className="orbit-face" />;
}

function Panel({ panel, slot }: { panel: OrbitPanel; slot: (typeof SLOTS)[number] }) {
  const [phi, arc, y, h] = slot;
  const n = Math.ceil(arc / MAX_STEP);
  const d = arc / n;
  const width = R * arc * RAD;
  const slice = width / n;
  const chord = 2 * R * Math.sin((d * RAD) / 2) + 1.2;
  const depth = R * Math.cos((d * RAD) / 2);
  const strips: ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const a = phi - arc / 2 + d * (i + 0.5);
    strips.push(
      <span
        key={i}
        className="orbit-strip"
        style={{
          width: px(chord),
          height: px(h),
          left: px(-chord / 2),
          top: px(y - h / 2),
          transform: `rotateY(${a.toFixed(3)}deg) translateZ(${px(depth)})`,
        }}
      >
        <span
          className="orbit-panel"
          data-kind={panel.kind}
          style={{
            width: px(width),
            height: px(h),
            left: px(-(i * slice) - (chord - slice) / 2),
          }}
        >
          <Face panel={panel} />
        </span>
      </span>,
    );
  }
  return (
    <span
      className="orbit-pnl"
      data-phi={phi}
      data-back={Math.cos(phi * RAD) < 0.02 || undefined}
    >
      {strips}
    </span>
  );
}

function FloatCard({ side, rows }: { side: "left" | "right"; rows: OrbitCard }) {
  return (
    <div className="orbit-card" data-side={side}>
      <div className="orbit-card-inner">
        {rows.map((row) => (
          <p key={row.label}>
            <b>{row.value}</b>
            <span>{row.label}</span>
          </p>
        ))}
      </div>
    </div>
  );
}

export function OrbitScene({
  panels,
  left,
  right,
  alt,
  ringSeconds = 60,
}: {
  panels: OrbitPanel[];
  left: OrbitCard;
  right: OrbitCard;
  alt: string;
  /** Seconds for one full turn of the ring. */
  ringSeconds?: number;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const spinRef = useRef<HTMLSpanElement>(null);

  // Scale the stage to the container; below ~720px it stops shrinking and crops.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const s = Math.min(1, Math.max(entry.contentRect.width / STAGE_W, 0.6));
      el.style.setProperty("--orbit-s", s.toFixed(4));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Turn the ring. Panels on the far side drop their content so nothing reads mirrored.
  useEffect(() => {
    const root = rootRef.current;
    const spin = spinRef.current;
    if (!root || !spin) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = Array.from(spin.querySelectorAll<HTMLElement>(".orbit-pnl")).map((el: HTMLElement) => ({
      el,
      phi: Number(el.dataset.phi),
      back: el.dataset.back !== undefined,
    }));
    const speed = 360 / ringSeconds;
    let raf = 0;
    let visible = true;
    let angle = 0;
    let last = performance.now();
    const frame = (now: number) => {
      angle = (angle + ((now - last) / 1000) * speed) % 360;
      last = now;
      spin.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
      for (const item of items) {
        const back = Math.cos((item.phi + angle) * RAD) < 0.02;
        if (back !== item.back) {
          item.back = back;
          if (back) item.el.dataset.back = "";
          else delete item.el.dataset.back;
        }
      }
      if (visible) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    });
    io.observe(root);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [ringSeconds]);

  const shown = SLOTS.map((slot, i) => ({ slot, panel: panels[i] ?? ({ kind: "blank" } as const) }));

  return (
    <div ref={rootRef} className="orbit" role="img" aria-label={alt}>
      <div className="orbit-stage" aria-hidden>
        <svg className="orbit-lines" viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}>
          <path className="orbit-line" style={{ "--len": "300" } as CSSProperties} d="M138 330C138 430 190 508 300 520" />
          <path className="orbit-line" style={{ "--len": "300" } as CSSProperties} d="M1066 404C1064 480 1010 536 924 544" />
          <path className="orbit-pulse" d="M138 330C138 430 190 508 300 520" />
          <path className="orbit-pulse" data-late d="M1066 404C1064 480 1010 536 924 544" />
        </svg>
        <div className="orbit-scene">
          <div className="orbit-world">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="orbit-bust"
              src="/images/hermes-bust.webp"
              alt=""
              width={2000}
              height={1125}
              fetchPriority="high"
              decoding="async"
            />
            <span className="orbit-ringwrap">
              <span className="orbit-tilt">
                <span className="orbit-path" />
                <span className="orbit-spin" ref={spinRef}>
                  {shown.map(({ slot, panel }, i) => (
                    <Panel key={i} slot={slot} panel={panel} />
                  ))}
                </span>
              </span>
            </span>
          </div>
        </div>
        <FloatCard side="left" rows={left} />
        <FloatCard side="right" rows={right} />
      </div>
    </div>
  );
}
