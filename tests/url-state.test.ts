import { describe, expect, it } from "vitest";

import { getDealSearchDefaults, getOutsourceDefaults } from "@/lib/presets";
import { decodeForm, encodeForm, parseStoredState } from "@/lib/url-state";

describe("URL state", () => {
  it("round-trips both form types", () => {
    for (const form of [getOutsourceDefaults("laundry"), getDealSearchDefaults("flight")]) {
      expect(decodeForm(encodeForm(form))).toEqual(form);
    }
  });

  it("rejects tampered or malformed values", () => {
    const form = getOutsourceDefaults("laundry");
    const bad = [
      { ...form, frequency: "daily" },
      { ...form, diyHours: -1 },
      { ...form, diyHours: 999 },
      { ...form, presetId: "flight" },
      { ...form, priorities: { ...form.priorities, "Kids / family": 2.5 } },
    ];
    for (const value of bad) {
      expect(decodeForm(btoa(JSON.stringify(value)))).toBeUndefined();
    }
    expect(decodeForm("not-base64!!")).toBeUndefined();
    expect(decodeForm(null)).toBeUndefined();
  });

  it("falls back per form when stored data is partly bad", () => {
    const fallback = { outsource: getOutsourceDefaults("house-cleaning"), "deal-search": getDealSearchDefaults("deal-shopping") };
    const stored = JSON.stringify({ mode: "deal-search", forms: { outsource: { junk: true }, "deal-search": getDealSearchDefaults("flight") } });
    const parsed = parseStoredState(stored, fallback)!;
    expect(parsed.mode).toBe("deal-search");
    expect(parsed.forms.outsource).toEqual(fallback.outsource);
    expect(parsed.forms["deal-search"].presetId).toBe("flight");
  });
});
