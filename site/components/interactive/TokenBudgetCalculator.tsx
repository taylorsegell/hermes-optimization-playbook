"use client";

import { useId, useState } from "react";
import { guideData } from "@/lib/guide-data";
import { Panel } from "./Panel";

const { budget, version } = guideData;
const TOKENS_PER_KB = budget.contextFileTokens / budget.contextFileKb;
// A default install: every toolset on, no project context file.
const DEFAULT_PREFIX = budget.systemPrompt + budget.toolSchemas;
// What the trim slider aims for once the reader has a file. An example, not a measurement.
const TRIM_TO_KB = 8;
const MAX_FILE_KB = 64;
const MAX_CALLS = 1_000_000;
const MAX_PRICE = 1_000;
const DAYS_PER_MONTH = 30;

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const short = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
// Past nine digits a full figure no longer fits its cell.
const int = {
  format: (n: number) => (Math.abs(n) >= 1e9 ? short : whole).format(n),
};
const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

const labelClass = "flex items-baseline justify-between gap-3 text-text-primary";
const valueClass = "font-mono text-xs text-text-tertiary";
const numberClass =
  "w-full rounded-sm border border-[var(--line-control)] bg-surface-bg px-2.5 py-1.5 font-mono text-sm text-text-primary";

function NumberField({
  label,
  hint,
  value,
  onChange,
  step = 1,
  max,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  max: number;
}) {
  const id = useId();
  const problem = Number.isNaN(value)
    ? "Enter a number."
    : value < 0
      ? "Enter 0 or more."
      : value > max
        ? `Enter ${whole.format(max)} or less.`
        : null;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-text-primary">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min={0}
        max={max}
        step={step}
        value={Number.isNaN(value) ? "" : value}
        onChange={(e) => onChange(e.target.valueAsNumber)}
        aria-invalid={problem ? true : undefined}
        aria-describedby={problem ? `${id}-problem` : undefined}
        className={`${numberClass} aria-[invalid]:border-[var(--accent-ink)]`}
      />
      {problem && (
        <p id={`${id}-problem`} className="text-xs text-[var(--accent-ink)]">
          {problem} Counted as 0 until then.
        </p>
      )}
      {hint && <p className="text-xs text-text-tertiary">{hint}</p>}
    </div>
  );
}

function Stat({
  label,
  value,
  note,
  accent = false,
}: {
  label: string;
  value: string;
  note?: string;
  accent?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 bg-[var(--surface-table)] px-4 py-3">
      <dt className="text-xs text-text-tertiary">{label}</dt>
      <dd
        className={`truncate font-mono text-xl tabular-nums ${accent ? "text-[var(--accent-ink)]" : "text-text-primary"}`}
      >
        {value}
      </dd>
      {note && <dd className="text-xs text-text-tertiary">{note}</dd>}
    </div>
  );
}

/**
 * What the fixed prefix costs. The token counts are the playbook's own
 * measurements (chapter 01); the usage and price fields are the reader's.
 * "Before" is the reader's setup today: a default install plus whatever
 * context file they say they have. Savings count only what they then change.
 * The context-file sliders scale the one measured file linearly, which is an
 * estimate and is labelled as one.
 */
export function TokenBudgetCalculator() {
  const [trimTools, setTrimTools] = useState(true);
  const [todayKb, setTodayKb] = useState(0);
  const [trimKb, setTrimKb] = useState(TRIM_TO_KB);
  const [calls, setCalls] = useState(200);
  const [hitRate, setHitRate] = useState(80);
  const [inputPrice, setInputPrice] = useState(3);
  const [cachedPrice, setCachedPrice] = useState(0.3);
  const toolsId = useId();
  const todayId = useId();
  const trimId = useId();
  const hitId = useId();

  const fileKb = Math.min(trimKb, todayKb);
  const tools = trimTools ? budget.toolSchemasTrimmed : budget.toolSchemas;
  const file = Math.round(fileKb * TOKENS_PER_KB);
  const before = DEFAULT_PREFIX + Math.round(todayKb * TOKENS_PER_KB);
  const prefix = budget.systemPrompt + file + tools;
  const safe = (n: number, max: number) =>
    Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0;
  const perDay = safe(calls, MAX_CALLS);
  const pricePerToken =
    ((hitRate / 100) * safe(cachedPrice, MAX_PRICE) +
      (1 - hitRate / 100) * safe(inputPrice, MAX_PRICE)) /
    1_000_000;
  const monthly = (tokens: number) =>
    tokens * perDay * DAYS_PER_MONTH * pricePerToken;
  const saved = before - prefix;
  const savedCost = monthly(saved);
  const baseline =
    todayKb > 0
      ? `every toolset on and a ${todayKb} KB context file`
      : "a default install";
  const reset = () => {
    setTrimTools(true);
    setTodayKb(0);
    setTrimKb(TRIM_TO_KB);
    setCalls(200);
    setHitRate(80);
    setInputPrice(3);
    setCachedPrice(0.3);
  };

  const segments = [
    { label: "Instructions", tokens: budget.systemPrompt, shade: "bg-text-tertiary" },
    { label: "Context file", tokens: file, shade: "bg-text-secondary" },
    { label: "Tool schemas", tokens: tools, shade: "bg-text-primary" },
  ];
  const scale = before;

  return (
    <Panel>
      <div className="grid md:grid-cols-2">
        <fieldset className="flex flex-col gap-5 p-4 md:border-r md:border-line-structure">
          <legend className="sr-only">Your setup</legend>

          <label htmlFor={toolsId} className="flex cursor-pointer items-start gap-3">
            <input
              id={toolsId}
              type="checkbox"
              checked={trimTools}
              onChange={(e) => setTrimTools(e.target.checked)}
              className="mt-0.5 size-4 accent-[var(--accent-ink)]"
            />
            <span>
              <span className="block text-text-primary">
                Disable the <code className="code-chip">browser</code> and{" "}
                <code className="code-chip">tts</code> toolsets
              </span>
              <span className="text-xs text-text-tertiary">
                Measured: −{int.format(budget.toolSchemas - budget.toolSchemasTrimmed)}{" "}
                tokens on every call
              </span>
            </span>
          </label>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={todayId} className={labelClass}>
              Your always-on context file today
              <span className={valueClass}>
                {todayKb === 0
                  ? "none"
                  : `${todayKb} KB ≈ ${int.format(before - DEFAULT_PREFIX)} tokens`}
              </span>
            </label>
            <input
              id={todayId}
              type="range"
              min={0}
              max={MAX_FILE_KB}
              step={1}
              value={todayKb}
              onChange={(e) => setTodayKb(e.target.valueAsNumber)}
              className="accent-[var(--accent-ink)]"
            />
            <p className="text-xs text-text-tertiary">
              A default install has none. Estimate, scaled from one measured{" "}
              {budget.contextFileKb} KB{" "}
              <code className="code-chip">AGENTS.md</code> that added{" "}
              {int.format(budget.contextFileTokens)} tokens.
            </p>
          </div>

          {todayKb > 0 && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={trimId} className={labelClass}>
                Trim it to
                <span className={valueClass}>
                  {fileKb} KB ≈ {int.format(file)} tokens
                </span>
              </label>
              <input
                id={trimId}
                type="range"
                min={0}
                max={todayKb}
                step={1}
                value={fileKb}
                onChange={(e) => setTrimKb(e.target.valueAsNumber)}
                className="accent-[var(--accent-ink)]"
              />
            </div>
          )}

          <details className="group border-t border-line-structure pt-4">
            <summary className="flex min-h-6 cursor-pointer list-none items-center justify-between text-text-secondary hover:text-text-primary [&::-webkit-details-marker]:hidden">
              Adjust usage and prices
              <span className="font-mono text-xs text-text-tertiary group-open:hidden">
                {int.format(perDay)} calls/day · {hitRate}% cached
              </span>
            </summary>
            <div className="mt-4 flex flex-col gap-5">
          <NumberField
            label="Model calls per day"
            value={calls}
            onChange={setCalls}
            max={MAX_CALLS}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor={hitId} className={labelClass}>
              Prompt-cache hit rate
              <span className={valueClass}>{hitRate}%</span>
            </label>
            <input
              id={hitId}
              type="range"
              min={0}
              max={100}
              step={5}
              value={hitRate}
              onChange={(e) => setHitRate(e.target.valueAsNumber)}
              className="accent-[var(--accent-ink)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <NumberField
              label="Input price"
              value={inputPrice}
              onChange={setInputPrice}
              step={0.01}
              max={MAX_PRICE}
            />
            <NumberField
              label="Cached-read price"
              value={cachedPrice}
              onChange={setCachedPrice}
              step={0.01}
              max={MAX_PRICE}
            />
            <p className="col-span-2 text-xs text-text-tertiary">
              US dollars per million tokens. These two are example values, not
              from the guide: enter your own model&apos;s prices.
            </p>
          </div>
            </div>
          </details>

          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-6 pointer-coarse:min-h-11 items-center self-start text-xs text-text-tertiary underline underline-offset-4 hover:text-text-primary"
          >
            Reset to the starting example
          </button>
        </fieldset>

        <div className="order-first flex flex-col border-b border-line-structure md:order-none md:border-b-0">
          <div className="flex flex-col gap-3 p-4">
            <p className="text-text-primary">Fixed prefix on every call</p>
            <div
              className="flex h-3 w-full overflow-hidden rounded-sm bg-surface-bg"
              role="img"
              aria-label={segments
                .map((s) => `${s.label} ${int.format(s.tokens)} tokens`)
                .join(", ")}
            >
              {segments.map((s) => (
                <div
                  key={s.label}
                  className={`${s.shade} h-full border-r border-[var(--surface-table)] transition-[width] last:border-r-0`}
                  style={{ width: `${(s.tokens / scale) * 100}%` }}
                />
              ))}
              {saved > 0 && (
                <div
                  className="saved-segment h-full transition-[width]"
                  style={{ width: `${(saved / scale) * 100}%` }}
                />
              )}
            </div>
            <ul className="flex flex-col gap-1">
              {segments.map((s) => (
                <li key={s.label} className="flex items-center gap-2">
                  <span className={`size-2.5 rounded-[1px] ${s.shade}`} />
                  <span className="flex-1">{s.label}</span>
                  <span className="font-mono text-xs text-text-primary">
                    {int.format(s.tokens)}
                  </span>
                </li>
              ))}
              {saved > 0 && (
                <li className="flex items-center gap-2 text-[var(--accent-ink)]">
                  <span className="saved-segment size-2.5 rounded-[1px]" />
                  <span className="flex-1">Removed by your changes</span>
                  <span className="font-mono text-xs">−{int.format(saved)}</span>
                </li>
              )}
            </ul>
            <p className="sr-only" role="status">
              Saving {usd.format(savedCost)} per month against {baseline},{" "}
              {int.format(prefix)} tokens per call.
            </p>
          </div>
          <dl className="mt-auto grid grid-cols-2 gap-px border-t border-[var(--line-table-divider)] bg-[var(--line-table-divider)]">
            <Stat
              label="Tokens per call"
              value={int.format(prefix)}
              note={
                saved === 0
                  ? "Nothing changed yet"
                  : `−${int.format(saved)} from ${int.format(before)} today`
              }
            />
            <Stat
              label="Tokens per day"
              value={int.format(prefix * perDay)}
              note="Before any conversation"
            />
            <Stat
              label="Prefix cost per month"
              value={usd.format(monthly(prefix))}
              note={`${DAYS_PER_MONTH} days at these prices`}
            />
            <Stat
              label="You save per month"
              value={usd.format(savedCost)}
              note={`vs. ${baseline}`}
              accent={saved > 0}
            />
          </dl>
        </div>
      </div>
      <p className="border-t border-line-structure bg-surface-bg px-4 py-2 text-xs text-text-tertiary">
        Token counts measured on a fresh Hermes Agent {version} install. Counts
        only the fixed prefix, not conversation or output. Run{" "}
        <code className="code-chip">hermes prompt-size</code> for your own
        numbers.
      </p>
    </Panel>
  );
}
