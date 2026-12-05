"use client";

import { useState } from "react";

import { ArrowTrendIcon, CheckIcon, HourglassIcon } from "@/components/icons";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { DecisionResult } from "@/lib/decision-types";
import type { ResultReadiness } from "@/lib/validation";
import { track } from "@/lib/analytics";
import { formatCurrency } from "@/lib/engine";

function formatLineValue(value: number, unit: "points" | "dollars") {
  if (unit === "points") return value > 0 ? `+${value}` : `${value}`;
  const rounded = Math.round(value);
  if (rounded === 0) return "$0";
  return `${rounded > 0 ? "+" : "-"}${formatCurrency(Math.abs(rounded))}`;
}

function CopyLinkButton() {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  const copy = async () => {
    track("copy-link");
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
    window.setTimeout(() => setStatus("idle"), 2500);
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={copy}
        className="rounded-[10px] bg-white px-4 py-2 text-sm font-semibold text-accent-deep ring-1 ring-inset ring-accent/25 transition hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/25"
      >
        Copy link to this result
      </button>
      <span role="status" className="text-sm text-ink/65">
        {status === "copied"
          ? "Link copied. It includes your answers."
          : status === "failed"
            ? "Couldn't copy. Copy the address bar instead."
            : ""}
      </span>
    </div>
  );
}

function Breakdown({ result }: { result: DecisionResult }) {
  const { breakdown } = result;

  return (
    <details
      className="group rounded-[16px] border border-white/70 bg-white/64 p-4 sm:p-5"
      onToggle={(event) => {
        if ((event.target as HTMLDetailsElement).open) track("explain-opened");
      }}
    >
      <summary className="cursor-pointer list-none text-sm font-semibold text-ink marker:hidden">
        <span className="flex items-center justify-between gap-3">
          <span>How we got this</span>
          <span aria-hidden className="text-accent-deep transition group-open:rotate-180">
            ▾
          </span>
        </span>
      </summary>
      <table className="mt-4 w-full text-sm">
        <caption className="sr-only">Score breakdown</caption>
        <tbody>
          {breakdown.lines.map((line) => (
            <tr key={line.label} className="border-b border-line/60 last:border-0">
              <th scope="row" className="py-2 pr-3 text-left font-normal text-ink/80">
                {line.label}
                {line.detail ? (
                  <span className="block text-xs text-muted">{line.detail}</span>
                ) : null}
              </th>
              <td
                className={`py-2 text-right font-semibold [font-variant-numeric:tabular-nums] ${
                  line.value >= 0 ? "text-accent-deep" : "text-[#b42318]"
                }`}
              >
                {formatLineValue(line.value, breakdown.unit)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-ink/15">
            <th scope="row" className="pt-3 text-left font-semibold text-ink">
              {breakdown.total.label}
            </th>
            <td className="pt-3 text-right font-semibold text-ink [font-variant-numeric:tabular-nums]">
              {breakdown.total.display}
            </td>
          </tr>
        </tfoot>
      </table>
      {breakdown.zeroLines.length ? (
        <p className="mt-3 text-xs leading-5 text-muted">
          No effect here: {breakdown.zeroLines.join(", ").toLowerCase()}.
        </p>
      ) : null}
      <p className="mt-2 text-xs leading-5 text-muted">{breakdown.note}</p>
    </details>
  );
}

type ResultPanelProps = {
  readiness: ResultReadiness;
  result: DecisionResult;
};

function PendingState({ readiness }: { readiness: ResultReadiness }) {
  return (
    <div className="space-y-4">
      <div className="rounded-[16px] border border-white/75 bg-white/84 p-5 sm:p-6">
        <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-accent">
          Result pending
        </p>
        <h3 className="mt-3 font-display text-2xl text-ink">
          Add a few more details to get a read.
        </h3>
        <p className="mt-3 text-sm leading-7 text-ink/68">
          There needs to be enough here to compare the money cost with the time
          cost.
        </p>
      </div>

      <div className="rounded-[16px] border border-white/70 bg-white/70 p-4 sm:p-5">
        <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-body">
          What still needs attention
        </p>
        <ul className="mt-3 space-y-3 text-sm leading-7 text-ink/72">
          {readiness.missing.map((item) => (
            <li key={item.label} className="flex items-start gap-3">
              <span
                className={`mt-1.5 flex h-5 w-5 items-center justify-center rounded-full ${
                  item.valid
                    ? "bg-accent-soft text-accent-deep"
                    : "bg-sand text-muted"
                }`}
              >
                {item.valid ? <CheckIcon /> : <HourglassIcon />}
              </span>
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ReadyState({ result }: { result: DecisionResult }) {
  return (
    <div className="space-y-4">
      <div className="rounded-[16px] border border-white/80 bg-white/88 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-accent">
              Best current read
            </p>
            <h3 className="mt-3 font-display text-2xl text-ink sm:text-[2rem]">
              {result.recommendation}
            </h3>
          </div>
          <div className="inline-flex shrink-0 whitespace-nowrap rounded-full bg-accent-soft px-3 py-1 text-[13px] font-extrabold uppercase tracking-[0.06em] text-accent-deep">
            {result.confidence} confidence
          </div>
        </div>

        <p className="mt-3 max-w-2xl text-sm leading-7 text-ink/72 sm:text-base">
          {result.summary}
        </p>

        {result.insightSummary ? (
          <div className="mt-4 rounded-[16px] border border-accent/12 bg-accent-soft/55 px-4 py-3">
            <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-accent-deep/80">
              Insight
            </p>
            <p className="mt-1.5 text-sm leading-6 text-ink/72">
              {result.insightSummary}
            </p>
          </div>
        ) : null}
      </div>

      <CopyLinkButton />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-[16px] bg-white/72 p-4">
          <p className="text-[13px] uppercase font-bold tracking-[0.06em] text-body">
            {result.netMoneyEstimate.label}
          </p>
          <p className="mt-2 text-lg font-semibold text-ink">
            {result.netMoneyEstimate.display}
          </p>
          <p className="mt-2 text-sm leading-6 text-ink/62">
            {result.netMoneyEstimate.context ?? "A practical money read for this choice."}
          </p>
        </div>

        <div className="rounded-[16px] bg-white/72 p-4">
          <p className="text-[13px] uppercase font-bold tracking-[0.06em] text-body">
            {result.netTimeEstimate.label}
          </p>
          <p className="mt-2 text-lg font-semibold text-ink">
            {result.netTimeEstimate.display}
          </p>
          <p className="mt-2 text-sm leading-6 text-ink/62">
            {result.netTimeEstimate.context ?? "How the choice changes your time."}
          </p>
        </div>

        <div className="rounded-[16px] bg-white/72 p-4 sm:col-span-2 xl:col-span-1">
          <p className="text-[13px] uppercase font-bold tracking-[0.06em] text-body">
            What this time could go toward
          </p>
          <p className="mt-2 text-sm leading-6 text-ink/72">
            {result.opportunityCostSummary}
          </p>
        </div>
      </div>

      {result.lenses?.length ? (
        <div className="grid gap-3 lg:grid-cols-3">
          {result.lenses.map((lens) => (
            <div
              key={lens.label}
              className="rounded-[16px] border border-white/70 bg-white/64 p-4"
            >
              <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-body">
                {lens.label}
              </p>
              <p className="mt-2 text-sm leading-6 text-ink/68">
                {lens.summary}
              </p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="rounded-[16px] border border-white/70 bg-white/64 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-accent-soft text-accent-deep">
            <ArrowTrendIcon />
          </span>
          <div>
            <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-body">
              Why
            </p>
            <p className="text-sm text-ink/62">
              Based on the inputs above.
            </p>
          </div>
        </div>

        <ul className="mt-4 space-y-3 text-sm leading-7 text-ink/72">
          {result.rationale.map((item) => (
            <li key={item} className="flex gap-3">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-accent" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      {result.flipPoints.length ? (
        <div className="rounded-[16px] border border-accent/15 bg-white/75 p-4 sm:p-5">
          <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-accent-deep">
            What would change this
          </p>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-ink/75">
            {result.flipPoints.map((point) => (
              <li key={point} className="flex gap-3">
                <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <Breakdown result={result} />

      {result.stoppingRule ? (
        <div className="rounded-[16px] border border-line bg-white/70 p-4 sm:p-5">
          <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-body">
            Stopping rule
          </p>
          <p className="mt-3 text-sm leading-7 text-ink/72">
            {result.stoppingRule}
          </p>
        </div>
      ) : null}

      {result.sensitivityNote ? (
        <div className="rounded-[16px] border border-line bg-white/70 p-4 sm:p-5">
          <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-body">
            Sensitivity and assumptions
          </p>
          <p className="mt-3 text-sm leading-7 text-ink/72">
            {result.sensitivityNote}
          </p>
        </div>
      ) : (
        <div className="rounded-[16px] border border-line/70 bg-white/55 p-4 sm:p-5">
          <p className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-body">
            Assumptions
          </p>
          <p className="mt-3 text-sm leading-7 text-ink/66">
            This depends mostly on the time, cost, and savings numbers you
            entered.
          </p>
        </div>
      )}
    </div>
  );
}

type Props = ResultPanelProps;

export function ResultPanel({ readiness, result }: Props) {
  return (
    <Card id="results" tone="accent" className="scroll-mt-4 px-4 py-5 sm:px-6 sm:py-6">
      <SectionHeader
        eyebrow="Step 4"
        title="Results"
        description="Updates as you change your answers."
      />

      <div className="mt-5 transition-all duration-300">
        {readiness.isReady ? (
          <ReadyState result={result} />
        ) : (
          <PendingState readiness={readiness} />
        )}
      </div>
    </Card>
  );
}
