import { describe, expect, it } from "vitest";

import { evaluateDecision, formatHours, getPrioritySlices, scoreDealSearch, scoreOutsource } from "@/lib/engine";
import { getDealSearchDefaults, getOutsourceDefaults } from "@/lib/presets";

import { randomPriorities, seeded, toMinutes } from "./helpers";

describe("presets", () => {
  // Locks in current behavior. If a tuning change moves one of these on
  // purpose, update the expectation in the same commit.
  it.each([
    ["house-cleaning", "Trial outsource for 1 month", "medium"],
    ["lawn-care", "Trial outsource for 1 month", "medium"],
    ["grocery-delivery", "Outsource it", "high"],
    ["laundry", "Outsource it", "high"],
  ] as const)("outsource preset %s → %s", (id, recommendation, confidence) => {
    const result = evaluateDecision(getOutsourceDefaults(id));
    expect(result.recommendation).toBe(recommendation);
    expect(result.confidence).toBe(confidence);
  });

  it.each([
    ["deal-shopping", "Do a quick search, then stop"],
    ["appliance", "Keep searching a bit longer"],
    ["flight", "Stop searching"],
  ] as const)("deal preset %s → %s", (id, recommendation) => {
    expect(evaluateDecision(getDealSearchDefaults(id)).recommendation).toBe(recommendation);
  });
});

describe("formatHours", () => {
  it.each([
    [0, "0 min"],
    [0.02, "0 min"],
    [0.5, "30 min"],
    [0.99, "1 hour"],
    [1, "1 hour"],
    [3.1, "3 hours 5 min"],
  ])("%s → %s", (hours, text) => {
    expect(formatHours(hours)).toBe(text);
  });
});

describe("priority split", () => {
  it("always adds up to the displayed total", () => {
    const random = seeded(7);
    for (let i = 0; i < 3000; i++) {
      const hours = Math.round(random() * 40) / 4 + random() * 0.2;
      const slices = getPrioritySlices(randomPriorities(random), hours);
      const sum = slices.reduce((total, slice) => total + Math.round(slice.hours * 60), 0);
      expect(sum).toBe(toMinutes(formatHours(hours)));
    }
  });

  it("matches the time shown in outsource results", () => {
    const random = seeded(11);
    for (let i = 0; i < 1000; i++) {
      const form = { ...getOutsourceDefaults("laundry"), diyHours: Math.round(random() * 40) / 4, priorities: randomPriorities(random) };
      const result = evaluateDecision(form);
      if (result.mode !== "outsource" || result.recommendationState === "keep-doing-it-yourself") continue;
      const parts = [...result.opportunityCostSummary.matchAll(/(\d+ hours?(?: \d+ min)?|\d+ min) for/g)];
      if (parts.length === 0) continue;
      const total = parts.reduce((sum, match) => sum + toMinutes(match[1]), 0);
      expect(total).toBe(toMinutes(result.netTimeEstimate.display));
    }
  });

  it("returns nothing when no shares are assigned", () => {
    const empty = { ...getOutsourceDefaults("laundry").priorities };
    Object.keys(empty).forEach((key) => (empty[key as keyof typeof empty] = 0));
    expect(getPrioritySlices(empty, 2)).toEqual([]);
  });
});

describe("outsource edge cases", () => {
  it("near-zero time back reads as coordination cost", () => {
    const result = evaluateDecision({ ...getOutsourceDefaults("lawn-care"), diyHours: 0.1 });
    expect(result.recommendation).toBe("Coordination cost cancels the savings");
    expect(result.rationale.join(" ")).toContain("almost no time back");
  });

  it("caps a trial recommendation at medium confidence", () => {
    const result = evaluateDecision(getOutsourceDefaults("house-cleaning"));
    expect(result.recommendationState).toBe("trial-outsource-for-1-month");
    expect(result.confidence).not.toBe("high");
  });

  it("breakdown lines add up to the score", () => {
    const form = getOutsourceDefaults("house-cleaning");
    const scored = scoreOutsource(form);
    const result = evaluateDecision(form);
    const sum = result.breakdown.lines.reduce((total, line) => total + line.value, 0);
    expect(sum).toBe(scored.practicalScore);
    expect(result.breakdown.total.value).toBe(scored.practicalScore);
  });
});

describe("deal search edge cases", () => {
  it("zero planned search time never says keep searching", () => {
    const result = evaluateDecision({ ...getDealSearchDefaults("deal-shopping"), searchHours: 0 });
    expect(result.recommendation).not.toBe("Keep searching a bit longer");
  });

  it("breakdown lines add up to the net value", () => {
    const form = getDealSearchDefaults("appliance");
    const result = evaluateDecision(form);
    const sum = result.breakdown.lines.reduce((total, line) => total + line.value, 0);
    expect(sum).toBeCloseTo(scoreDealSearch(form).expectedValue, 6);
  });

  it("shows savings as a share of price", () => {
    const result = evaluateDecision(getDealSearchDefaults("deal-shopping"));
    expect(result.rationale[0]).toContain("15% of the $240 price");
  });
});

describe("flip points", () => {
  const extractMoney = (text: string) => Number(text.match(/\$([\d,]+)/)![1].replace(",", ""));

  it("outsource quote flips really change the recommendation", () => {
    for (const id of ["house-cleaning", "lawn-care", "grocery-delivery", "laundry"] as const) {
      const form = getOutsourceDefaults(id);
      const base = scoreOutsource(form).state;
      for (const point of evaluateDecision(form).flipPoints.filter((p) => p.includes("quote") || p.startsWith("At $"))) {
        expect(scoreOutsource({ ...form, outsourceCost: extractMoney(point) }).state).not.toBe(base);
      }
    }
  });

  it("deal savings flips really change the recommendation", () => {
    for (const id of ["deal-shopping", "appliance", "flight"] as const) {
      const form = getDealSearchDefaults(id);
      const base = scoreDealSearch(form).state;
      for (const point of evaluateDecision(form).flipPoints.filter((p) => p.includes("save") || p.includes("savings"))) {
        expect(scoreDealSearch({ ...form, likelySavings: extractMoney(point) }).state).not.toBe(base);
      }
    }
  });
});
