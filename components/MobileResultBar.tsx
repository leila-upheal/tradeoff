"use client";

import { useEffect, useState } from "react";

type MobileResultBarProps = {
  targetId: string;
  recommendation?: string;
};

/** Small-screen shortcut to the result, hidden once the result is on screen. */
export function MobileResultBar({ targetId, recommendation }: MobileResultBarProps) {
  const [resultVisible, setResultVisible] = useState(false);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setResultVisible(entry.isIntersecting),
      { threshold: 0.15 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [targetId]);

  if (resultVisible) return null;

  return (
    <div className="no-print fixed inset-x-3 bottom-3 z-30 lg:hidden">
      <button
        type="button"
        onClick={() =>
          document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" })
        }
        className="flex w-full items-center justify-between gap-3 rounded-[22px] bg-accent-deep px-5 py-3.5 text-left text-white shadow-soft focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/30"
      >
        <span className="min-w-0">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-white/75">
            {recommendation ? "Current read" : "Result"}
          </span>
          <span className="block truncate text-sm font-semibold">
            {recommendation ?? "Add a few more details"}
          </span>
        </span>
        <span className="shrink-0 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold">
          See result ↓
        </span>
      </button>
    </div>
  );
}
