import type { PriorityAllocation, PriorityCategory } from "@/lib/form-types";

import { formatHours, joinWithAnd } from "./format";

export type PrioritySlice = { category: PriorityCategory; hours: number };

// Splits the real hours (not a fixed 5) across priorities in proportion to the
// user's shares. Works in 5-minute units with largest-remainder rounding so the
// displayed slices always add up to the displayed total.
export function getPrioritySlices(
  priorities: PriorityAllocation,
  hours: number,
): PrioritySlice[] {
  const weighted = (Object.entries(priorities) as [PriorityCategory, number][]).filter(
    ([, shares]) => shares > 0,
  );
  const totalShares = weighted.reduce((sum, [, shares]) => sum + shares, 0);

  if (totalShares === 0) {
    return [];
  }

  const totalUnits = Math.round((Math.max(hours, 0) * 60) / 5);
  const exact = weighted.map(([category, shares], index) => {
    const units = (shares / totalShares) * totalUnits;
    return { category, index, units: Math.floor(units), remainder: units % 1 };
  });
  let leftover = totalUnits - exact.reduce((sum, slice) => sum + slice.units, 0);

  [...exact]
    .sort((left, right) => right.remainder - left.remainder || left.index - right.index)
    .forEach((slice) => {
      if (leftover > 0) {
        slice.units += 1;
        leftover -= 1;
      }
    });

  return exact
    .filter((slice) => slice.units > 0)
    .map((slice) => ({ category: slice.category, hours: (slice.units * 5) / 60 }))
    .sort((left, right) => right.hours - left.hours);
}

export function summarizeOpportunityAllocation(
  priorities: PriorityAllocation,
  hours: number,
  framing: "reclaimed" | "spent" | "preserved",
) {
  const slices = hours >= 0.1 ? getPrioritySlices(priorities, hours) : [];

  if (slices.length === 0) {
    return framing === "spent"
      ? "The time cost here is small."
      : "This choice does not change your time much.";
  }

  const joinedParts = joinWithAnd(
    slices.map((slice) => `${formatHours(slice.hours)} for ${slice.category.toLowerCase()}`),
  );

  if (framing === "reclaimed") {
    return `That time could go to about ${joinedParts}.`;
  }

  if (framing === "preserved") {
    return `Stopping here keeps about ${joinedParts} available.`;
  }

  return `Continuing likely uses about ${joinedParts} instead.`;
}
