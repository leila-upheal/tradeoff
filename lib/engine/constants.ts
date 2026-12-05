// Every score, weight and threshold the engine uses lives here, so tuning
// happens in one place and the tests catch unintended changes.
import type {
  BarrierLevel,
  BudgetRealityLevel,
  DealEnjoymentLevel,
  FrictionLevel,
  PersonalValueLevel,
  QualityRiskLevel,
  TaskFrequency,
  TimeUsefulnessLevel,
  UrgencyLevel,
} from "@/lib/form-types";

/** Hours of setup, messaging and follow-up that handing a task off costs. */
export const COORDINATION_HOURS: Record<FrictionLevel, number> = {
  low: 0.15,
  medium: 0.4,
  high: 0.75,
};

/** Points subtracted for handoff hassle (on top of the hours above). */
export const HANDOFF_PENALTY: Record<FrictionLevel, number> = {
  low: 0,
  medium: 1,
  high: 2,
};

export const FREQUENCY_SCORES: Record<TaskFrequency, number> = {
  "one-time": -1,
  occasional: 1,
  recurring: 3,
};

export const PERSONAL_VALUE_SCORES: Record<PersonalValueLevel, number> = {
  "hate-it": 2,
  neutral: 0,
  "enjoy-it": -1,
  "would-miss-it": -3,
};

export const TIME_USEFULNESS_SCORES: Record<TimeUsefulnessLevel, number> = {
  "not-really": -2,
  somewhat: 1,
  yes: 3,
};

export const BUDGET_SCORES: Record<BudgetRealityLevel, number> = {
  easy: 1,
  stretch: -1,
  "not-realistic": -4,
};

export const TRUST_SCORES: Record<BarrierLevel, number> = {
  none: 0,
  some: -2,
  high: -5,
};

export const QUALITY_SCORES: Record<QualityRiskLevel, number> = {
  low: 0,
  medium: -1,
  high: -4,
};

/** Task-size points: [upper bound in hours (exclusive), points]. Doubled in the score. */
export const TASK_BURDEN_BANDS: [number, number][] = [
  [1, 0],
  [2, 1],
  [3.5, 2],
  [Infinity, 3],
];
export const TASK_BURDEN_WEIGHT = 2;

/** Price per hour saved: [upper bound in $/hour, points]. */
export const HOURLY_COST_BANDS: [number, number][] = [
  [18, 2],
  [35, 1],
  [60, 0],
  [90, -1],
  [Infinity, -3],
];

export const OUTSOURCE_THRESHOLDS = {
  /** Less time back than this (hours) means handoff eats the gain. */
  minUsefulTimeBack: 0.25,
  /** Floor used when dividing by time saved, to avoid infinite $/hour. */
  hourlyCostTimeFloor: 0.25,
  /** "Money is the constraint" needs a decent case otherwise. */
  budgetBlockMinScore: 2,
  budgetBlockMinHours: 1,
  /** High handoff friction cancels small savings up to this many hours. */
  highFrictionMaxHours: 1.25,
  /** Score needed to recommend outsourcing (or a trial). */
  outsourceMinScore: 6,
  /** Mixed signals at or above this turn "outsource" into "trial". */
  trialMixedSignals: 2,
  /** Score needed for a split recommendation. */
  splitMinScore: 3,
  /** Score at or below this means keep doing it yourself. */
  keepMaxScore: -2,
  highConfidenceMinScore: 7,
  highConfidenceMaxScore: -3,
  lowConfidenceMixedSignals: 3,
  lowConfidencePenalty: 3,
} as const;

/** Value of time lost to delay, as a share of an hour, per hour searched. */
export const URGENCY_HOURS: Record<UrgencyLevel, number> = {
  low: 0.1,
  medium: 0.35,
  high: 0.8,
};

/** Enjoyment (or dislike) of deal hunting, in hours of time value. */
export const DEAL_ENJOYMENT_HOURS: Record<DealEnjoymentLevel, number> = {
  "hate-it": -0.15,
  neutral: 0,
  "enjoy-it": 0.2,
};

/** Longer searches find less per minute: [upper bound in hours, share kept]. */
export const DIMINISHING_SAVINGS_BANDS: [number, number][] = [
  [0.25, 1],
  [0.5, 0.9],
  [1, 0.75],
  [1.5, 0.6],
  [Infinity, 0.45],
];

/** Share of the likely savings a quick search captures, by planned length. */
export const QUICK_SEARCH_SHARE_BANDS: [number, number][] = [
  [0.25, 1],
  [0.5, 0.65],
  [1, 0.45],
  [Infinity, 0.3],
];

export const DEAL_THRESHOLDS = {
  /** Net value ($) needed to recommend continuing the planned search. */
  keepSearchingMinValue: 12,
  /** Only short planned searches can be "keep searching". */
  keepSearchingMaxHours: 0.75,
  /** Net value ($) a quick search must clear. */
  quickSearchMinValue: 4,
  /** Plans longer than this get trimmed to a quick search. */
  quickSearchLongPlanHours: 0.5,
  quickSearchHours: 0.25,
  quickSearchUrgentHours: 0.17,
  /** Delay cost stops growing after this many hours. */
  maxDelayHours: 1.5,
  /** "Close call" band: max(min, share × hourly value). */
  closeCallMin: 8,
  closeCallHourlyShare: 0.2,
} as const;

/** Returns the points for the first band whose upper bound the value fits under. */
export function lookupBand(
  bands: [number, number][],
  value: number,
  { inclusive = true }: { inclusive?: boolean } = {},
) {
  const match = bands.find(([upperBound]) => (inclusive ? value <= upperBound : value < upperBound));
  return match?.[1] ?? bands.at(-1)![1];
}
