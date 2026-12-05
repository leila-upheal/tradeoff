import { PRIORITY_OPTIONS } from "@/lib/form-types";
import type {
  DealSearchFormState,
  OutsourceFormState,
  PriorityAllocation,
} from "@/lib/form-types";
import type { DealPresetId, OutsourcePresetId } from "@/lib/types";

const DEFAULT_PRIORITY_SPLIT: PriorityAllocation = {
  "Kids / family": 1,
  "Partner / relationships": 1,
  "Exercise / health": 1,
  "Rest / recovery": 1,
  "Work / earning": 0,
  "Friends / community": 0,
  "Hobbies / creativity": 1,
  "General life admin": 0,
};

const PRESET_PRIORITY_SPLITS: Record<OutsourcePresetId | DealPresetId, PriorityAllocation> = {
  "house-cleaning": {
    "Kids / family": 2,
    "Partner / relationships": 1,
    "Exercise / health": 1,
    "Rest / recovery": 1,
    "Work / earning": 0,
    "Friends / community": 0,
    "Hobbies / creativity": 0,
    "General life admin": 0,
  },
  "lawn-care": {
    "Kids / family": 1,
    "Partner / relationships": 1,
    "Exercise / health": 1,
    "Rest / recovery": 1,
    "Work / earning": 0,
    "Friends / community": 0,
    "Hobbies / creativity": 1,
    "General life admin": 0,
  },
  "grocery-delivery": {
    "Kids / family": 1,
    "Partner / relationships": 0,
    "Exercise / health": 1,
    "Rest / recovery": 1,
    "Work / earning": 1,
    "Friends / community": 0,
    "Hobbies / creativity": 0,
    "General life admin": 1,
  },
  laundry: {
    "Kids / family": 1,
    "Partner / relationships": 1,
    "Exercise / health": 0,
    "Rest / recovery": 1,
    "Work / earning": 0,
    "Friends / community": 0,
    "Hobbies / creativity": 1,
    "General life admin": 1,
  },
  "deal-shopping": {
    "Kids / family": 1,
    "Partner / relationships": 1,
    "Exercise / health": 0,
    "Rest / recovery": 1,
    "Work / earning": 1,
    "Friends / community": 0,
    "Hobbies / creativity": 1,
    "General life admin": 0,
  },
  appliance: {
    "Kids / family": 2,
    "Partner / relationships": 1,
    "Exercise / health": 0,
    "Rest / recovery": 1,
    "Work / earning": 0,
    "Friends / community": 0,
    "Hobbies / creativity": 1,
    "General life admin": 0,
  },
  flight: {
    "Kids / family": 1,
    "Partner / relationships": 1,
    "Exercise / health": 0,
    "Rest / recovery": 1,
    "Work / earning": 1,
    "Friends / community": 1,
    "Hobbies / creativity": 0,
    "General life admin": 0,
  },
};

const OUTSOURCE_PRESETS: Record<OutsourcePresetId, Omit<OutsourceFormState, "mode" | "presetId">> = {
  "house-cleaning": {
    diyHours: 3.5,
    outsourceCost: 160,
    frequency: "recurring",
    handoffFriction: "medium",
    trustBarrier: "some",
    qualityRisk: "medium",
    personalValue: "hate-it",
    timeUsefulness: "yes",
    budgetReality: "stretch",
    splitPotential: "yes",
    priorities: PRESET_PRIORITY_SPLITS["house-cleaning"],
  },
  "lawn-care": {
    diyHours: 2,
    outsourceCost: 55,
    frequency: "recurring",
    handoffFriction: "low",
    trustBarrier: "none",
    qualityRisk: "medium",
    personalValue: "neutral",
    timeUsefulness: "somewhat",
    budgetReality: "easy",
    splitPotential: "yes",
    priorities: PRESET_PRIORITY_SPLITS["lawn-care"],
  },
  "grocery-delivery": {
    diyHours: 1.5,
    outsourceCost: 22,
    frequency: "recurring",
    handoffFriction: "low",
    trustBarrier: "none",
    qualityRisk: "low",
    personalValue: "neutral",
    timeUsefulness: "yes",
    budgetReality: "stretch",
    splitPotential: "yes",
    priorities: PRESET_PRIORITY_SPLITS["grocery-delivery"],
  },
  laundry: {
    diyHours: 2.5,
    outsourceCost: 38,
    frequency: "recurring",
    handoffFriction: "medium",
    trustBarrier: "none",
    qualityRisk: "medium",
    personalValue: "hate-it",
    timeUsefulness: "yes",
    budgetReality: "stretch",
    splitPotential: "yes",
    priorities: PRESET_PRIORITY_SPLITS.laundry,
  },
};

const DEAL_SEARCH_PRESETS: Record<DealPresetId, Omit<DealSearchFormState, "mode" | "presetId">> = {
  "deal-shopping": {
    productPrice: 240,
    likelySavings: 35,
    searchHours: 1,
    urgency: "medium",
    dealEnjoyment: "enjoy-it",
    hourlyTimeValue: 48,
    priorities: PRESET_PRIORITY_SPLITS["deal-shopping"],
  },
  appliance: {
    productPrice: 900,
    likelySavings: 90,
    searchHours: 0.75,
    urgency: "low",
    dealEnjoyment: "neutral",
    hourlyTimeValue: 50,
    priorities: PRESET_PRIORITY_SPLITS.appliance,
  },
  flight: {
    productPrice: 450,
    likelySavings: 40,
    searchHours: 1,
    urgency: "high",
    dealEnjoyment: "hate-it",
    hourlyTimeValue: 50,
    priorities: PRESET_PRIORITY_SPLITS.flight,
  },
};

export function createEmptyPriorityAllocation(): PriorityAllocation {
  return PRIORITY_OPTIONS.reduce((accumulator, category) => {
    accumulator[category] = 0;
    return accumulator;
  }, {} as PriorityAllocation);
}

export function createPriorityAllocation(
  overrides?: Partial<PriorityAllocation>,
): PriorityAllocation {
  return {
    ...createEmptyPriorityAllocation(),
    ...DEFAULT_PRIORITY_SPLIT,
    ...overrides,
  };
}

export function getOutsourceDefaults(presetId: OutsourcePresetId): OutsourceFormState {
  const preset = OUTSOURCE_PRESETS[presetId];

  return {
    mode: "outsource",
    presetId,
    ...preset,
    priorities: createPriorityAllocation(preset.priorities),
  };
}

export function getDealSearchDefaults(presetId: DealPresetId): DealSearchFormState {
  const preset = DEAL_SEARCH_PRESETS[presetId];

  return {
    mode: "deal-search",
    presetId,
    ...preset,
    priorities: createPriorityAllocation(preset.priorities),
  };
}


export function isOutsourcePreset(id: string): id is OutsourcePresetId {
  return id in OUTSOURCE_PRESETS;
}

export function isDealPreset(id: string): id is DealPresetId {
  return id in DEAL_SEARCH_PRESETS;
}
