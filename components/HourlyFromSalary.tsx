"use client";

import { useId, useState } from "react";

// ~2,080 working hours a year (40 hours × 52 weeks).
const WORK_HOURS_PER_YEAR = 2080;

export function HourlyFromSalary({ onApply }: { onApply: (hourly: number) => void }) {
  const [open, setOpen] = useState(false);
  const [salary, setSalary] = useState("");
  const inputId = useId();
  const annual = Number(salary.replace(/[^0-9.]/g, ""));
  const hourly = Number.isFinite(annual) && annual > 0 ? Math.round(annual / WORK_HOURS_PER_YEAR) : undefined;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="self-start text-sm font-semibold text-accent-deep underline decoration-accent/40 underline-offset-4 hover:decoration-accent"
      >
        Not sure? Work it out from your pay
      </button>
    );
  }

  return (
    <div className="rounded-[18px] border border-line bg-white/80 p-3">
      <label htmlFor={inputId} className="text-sm font-semibold text-ink">
        Annual pay before tax
      </label>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[9rem] flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink/60">$</span>
          <input
            id={inputId}
            inputMode="numeric"
            value={salary}
            onChange={(event) => setSalary(event.target.value)}
            placeholder="95,000"
            className="w-full rounded-[14px] border border-line bg-white py-2.5 pl-7 pr-3 text-base text-ink outline-none focus:border-accent/35 focus:ring-4 focus:ring-accent/10"
          />
        </div>
        <button
          type="button"
          disabled={hourly === undefined}
          onClick={() => {
            if (hourly !== undefined) {
              onApply(hourly);
              setOpen(false);
            }
          }}
          className="rounded-full bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-50"
        >
          {hourly === undefined ? "Use hourly value" : `Use $${hourly}/hr`}
        </button>
      </div>
      <p className="mt-2 text-xs leading-5 text-ink/60">
        Based on about 2,080 working hours a year. Your free time may be worth more or less than that, so adjust if it feels off.
      </p>
    </div>
  );
}
