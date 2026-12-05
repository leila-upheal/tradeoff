import type { OutsourceFormState } from "@/lib/form-types";
import type {
  DecisionConfidence,
  OutsourceDecisionResult,
  ScoreLine,
} from "@/lib/decision-types";

import { summarizeOpportunityAllocation } from "./allocation";
import {
  BUDGET_SCORES,
  COORDINATION_HOURS,
  FREQUENCY_SCORES,
  HANDOFF_PENALTY,
  HOURLY_COST_BANDS,
  lookupBand,
  OUTSOURCE_THRESHOLDS as T,
  PERSONAL_VALUE_SCORES,
  QUALITY_SCORES,
  TASK_BURDEN_BANDS,
  TASK_BURDEN_WEIGHT,
  TIME_USEFULNESS_SCORES,
  TRUST_SCORES,
} from "./constants";
import { findNearestFlips } from "./flip";
import {
  formatCurrency,
  formatHours,
  formatSignedHours,
  formatSignedPoints,
} from "./format";

export type OutsourceState =
  | "outsource-it"
  | "keep-doing-it-yourself"
  | "trial-outsource-for-1-month"
  | "outsource-only-the-worst-part"
  | "batch-it"
  | "reduce-the-standard"
  | "reduce-frequency"
  | "redesign-the-system"
  | "coordination-cost-cancels-the-savings"
  | "money-is-the-actual-constraint"
  | "not-enough-clarity-yet";

const LABELS: Record<OutsourceState, string> = {
  "outsource-it": "Outsource it",
  "keep-doing-it-yourself": "Keep doing it yourself",
  "trial-outsource-for-1-month": "Trial outsource for 1 month",
  "outsource-only-the-worst-part": "Outsource only the worst part",
  "batch-it": "Batch it",
  "reduce-the-standard": "Reduce the standard",
  "reduce-frequency": "Reduce frequency",
  "redesign-the-system": "Redesign the system",
  "coordination-cost-cancels-the-savings": "Coordination cost cancels the savings",
  "money-is-the-actual-constraint": "Money is the actual constraint",
  "not-enough-clarity-yet": "Not enough clarity yet",
};

const SUMMARIES: Record<OutsourceState, string> = {
  "outsource-it": `This looks worth handing off. The time burden is real, the task repeats enough to justify setup, and the practical barriers are low enough that help should create real relief.`,
  "keep-doing-it-yourself": `Keeping this yourself looks more grounded than outsourcing it. Either the task has real personal value, or the handoff risks are high enough that paying for help would not feel clean in practice.`,
  "trial-outsource-for-1-month": `The case for help is real, but not clean enough for a confident permanent call. A short trial is the safest way to see whether this actually removes work or just changes its shape.`,
  "outsource-only-the-worst-part": `An all-or-nothing choice is too blunt here. The strongest move is to hand off the most draining part while keeping the parts where your standards or preferences matter most.`,
  "batch-it": `The problem looks less like the task itself and more like how often it interrupts your week. A batching approach may recover most of the benefit without adding a service relationship.`,
  "reduce-the-standard": `The current standard appears to be carrying more weight than the task really needs to. Lowering the bar slightly may beat either full DIY effort or full outsourcing.`,
  "reduce-frequency": `This likely does not need to happen as often as it currently does. Reducing the cadence may solve more of the burden than outsourcing would.`,
  "redesign-the-system": `The best answer here is probably not pure DIY or pure outsourcing. A system change would likely help more than pushing harder on the current setup.`,
  "coordination-cost-cancels-the-savings": `The raw time math is not the real issue here. The setup, access, and follow-up burden are taking too much back for outsourcing to feel genuinely relieving.`,
  "money-is-the-actual-constraint": `Handing this off may help in theory, but the budget side is the real blocker right now. That is different from the task not being worth help.`,
  "not-enough-clarity-yet": `This is a close call with mixed signals. The right move depends on whether the time back would be meaningfully usable and whether the real-world handoff would stay manageable.`,
};

function getRedesignState(inputs: OutsourceFormState): OutsourceState {
  if (inputs.presetId === "grocery-delivery") {
    return "batch-it";
  }

  return inputs.frequency === "recurring" ? "reduce-frequency" : "reduce-the-standard";
}

/** Pure scoring: no wording. Used by the result builder and the flip search. */
export function scoreOutsource(inputs: OutsourceFormState) {
  const coordinationHours = COORDINATION_HOURS[inputs.handoffFriction];
  const savedTimeHours = Math.max(inputs.diyHours - coordinationHours, 0);
  const effectiveHourlyCost =
    inputs.outsourceCost / Math.max(savedTimeHours, T.hourlyCostTimeFloor);

  const lines: ScoreLine[] = [
    {
      label: "Task size",
      value: lookupBand(TASK_BURDEN_BANDS, inputs.diyHours, { inclusive: false }) * TASK_BURDEN_WEIGHT,
      detail: `${formatHours(inputs.diyHours)} each time`,
    },
    { label: "How often", value: FREQUENCY_SCORES[inputs.frequency], detail: inputs.frequency.replace("-", " ") },
    { label: "Time back is usable", value: TIME_USEFULNESS_SCORES[inputs.timeUsefulness], detail: inputs.timeUsefulness.replace("-", " ") },
    {
      label: "Price per hour saved",
      value: lookupBand(HOURLY_COST_BANDS, effectiveHourlyCost),
      detail: savedTimeHours < T.minUsefulTimeBack ? "almost no time back" : `${formatCurrency(effectiveHourlyCost)}/hour`,
    },
    { label: "Budget", value: BUDGET_SCORES[inputs.budgetReality], detail: inputs.budgetReality.replace("-", " ") },
    { label: "Trust or access", value: TRUST_SCORES[inputs.trustBarrier], detail: `${inputs.trustBarrier} barrier` },
    { label: "Quality risk", value: QUALITY_SCORES[inputs.qualityRisk], detail: inputs.qualityRisk },
    { label: "Personal value", value: PERSONAL_VALUE_SCORES[inputs.personalValue], detail: inputs.personalValue.replaceAll("-", " ") },
    { label: "Handoff hassle", value: -HANDOFF_PENALTY[inputs.handoffFriction], detail: inputs.handoffFriction },
  ];
  const practicalScore = lines.reduce((sum, line) => sum + line.value, 0);

  const feasibilityPenalty =
    (inputs.trustBarrier === "high" ? 3 : 0) +
    (inputs.qualityRisk === "high" ? 3 : 0) +
    (inputs.budgetReality === "not-realistic" ? 3 : 0);
  const mixedSignals =
    (inputs.personalValue === "enjoy-it" || inputs.personalValue === "would-miss-it" ? 1 : 0) +
    (inputs.handoffFriction === "high" ? 1 : 0) +
    (inputs.trustBarrier === "some" ? 1 : 0) +
    (inputs.qualityRisk === "medium" ? 1 : 0) +
    (inputs.timeUsefulness === "somewhat" ? 1 : 0);

  // Rules are checked in order; hard stops come first and override the score.
  let state: OutsourceState = "not-enough-clarity-yet";

  if (savedTimeHours < T.minUsefulTimeBack) {
    state = "coordination-cost-cancels-the-savings";
  } else if (
    inputs.budgetReality === "not-realistic" &&
    practicalScore >= T.budgetBlockMinScore &&
    savedTimeHours >= T.budgetBlockMinHours
  ) {
    state = "money-is-the-actual-constraint";
  } else if (
    inputs.handoffFriction === "high" &&
    savedTimeHours <= T.highFrictionMaxHours &&
    inputs.trustBarrier !== "high"
  ) {
    state = "coordination-cost-cancels-the-savings";
  } else if (inputs.trustBarrier === "high" || inputs.qualityRisk === "high") {
    state =
      inputs.splitPotential === "yes" && inputs.personalValue !== "would-miss-it"
        ? "outsource-only-the-worst-part"
        : inputs.personalValue === "hate-it"
          ? getRedesignState(inputs)
          : "keep-doing-it-yourself";
  } else if (
    practicalScore >= T.outsourceMinScore &&
    inputs.personalValue !== "would-miss-it" &&
    inputs.budgetReality !== "not-realistic"
  ) {
    state = mixedSignals >= T.trialMixedSignals ? "trial-outsource-for-1-month" : "outsource-it";
  } else if (
    practicalScore >= T.splitMinScore &&
    inputs.splitPotential === "yes" &&
    (inputs.personalValue === "enjoy-it" ||
      inputs.handoffFriction === "medium" ||
      inputs.qualityRisk === "medium")
  ) {
    // Applies to "would miss it" too when there's friction or quality risk:
    // hand off the worst part and keep the rest.
    state = "outsource-only-the-worst-part";
  } else if (practicalScore <= T.keepMaxScore || inputs.personalValue === "would-miss-it") {
    state = "keep-doing-it-yourself";
  } else if (
    inputs.frequency === "recurring" &&
    inputs.personalValue === "hate-it" &&
    inputs.budgetReality !== "easy"
  ) {
    state = getRedesignState(inputs);
  }

  const baseConfidence: DecisionConfidence =
    feasibilityPenalty >= T.lowConfidencePenalty || mixedSignals >= T.lowConfidenceMixedSignals
      ? "low"
      : practicalScore >= T.highConfidenceMinScore || practicalScore <= T.highConfidenceMaxScore
        ? "high"
        : "medium";
  // A trial is itself a sign of uncertainty.
  const confidence: DecisionConfidence =
    state === "trial-outsource-for-1-month" && baseConfidence === "high" ? "medium" : baseConfidence;

  return {
    coordinationHours,
    savedTimeHours,
    effectiveHourlyCost,
    lines,
    practicalScore,
    mixedSignals,
    state,
    confidence,
  };
}

function getFlipPoints(inputs: OutsourceFormState) {
  const messages: string[] = [];
  const quoteMax = Math.max(inputs.outsourceCost * 3, inputs.outsourceCost + 200);
  const quote = findNearestFlips(inputs.outsourceCost, { min: 0, max: quoteMax, step: 5 }, (value) =>
    scoreOutsource({ ...inputs, outsourceCost: value }).state,
  );
  const hours = findNearestFlips(inputs.diyHours, { min: 0, max: 12, step: 0.25 }, (value) =>
    scoreOutsource({ ...inputs, diyHours: value }).state,
  );

  if (quote.below) {
    messages.push(
      `At a quote of ${formatCurrency(quote.below.value)} or less, this becomes “${LABELS[quote.below.state]}.”`,
    );
  }
  if (quote.above) {
    messages.push(
      `At ${formatCurrency(quote.above.value)} or more, it becomes “${LABELS[quote.above.state]}.”`,
    );
  }
  if (hours.below) {
    messages.push(
      `If the task took ${formatHours(hours.below.value)} or less, it becomes “${LABELS[hours.below.state]}.”`,
    );
  } else if (hours.above) {
    messages.push(
      `If the task took ${formatHours(hours.above.value)} or more, it becomes “${LABELS[hours.above.state]}.”`,
    );
  }

  return messages;
}

function getInsight(state: OutsourceState, inputs: OutsourceFormState, savedTimeHours: number) {
  switch (state) {
    case "money-is-the-actual-constraint":
      return "The issue is not whether help would be useful. It is that the current spend does not feel realistic.";
    case "coordination-cost-cancels-the-savings":
      return "In theory this could save time, but the handoff work is eating too much of the gain.";
    case "outsource-it":
      return savedTimeHours >= 2
        ? "The case for handing this off is mostly about protecting recurring time, not chasing efficiency for its own sake."
        : undefined;
    case "keep-doing-it-yourself":
      return inputs.personalValue === "enjoy-it" || inputs.personalValue === "would-miss-it"
        ? "Keeping it yourself is reasonable because the task has real personal value for you."
        : "Outsourcing does not look clean enough in real life to beat just doing it yourself.";
    case "outsource-only-the-worst-part":
      return "A split approach avoids forcing an all-or-nothing decision where neither option is great.";
    case "reduce-frequency":
      return "The problem may be the current cadence more than the task itself.";
    case "batch-it":
      return "You may get most of the benefit by doing this less often and with fewer starts and stops.";
    case "reduce-the-standard":
      return "The biggest win may be lowering the standard instead of paying someone else to maintain it.";
    default:
      return undefined;
  }
}

function getSensitivityNote(
  inputs: OutsourceFormState,
  scored: ReturnType<typeof scoreOutsource>,
) {
  if (scored.confidence === "high") return undefined;
  if (scored.state === "trial-outsource-for-1-month") {
    return "This is promising, but still uncertain. A short trial is more reliable than trying to reason your way to certainty up front.";
  }
  if (scored.state === "not-enough-clarity-yet") {
    return `This looks close. A cleaner quote, or a more realistic read on whether ${formatHours(
      scored.savedTimeHours,
    )} would become usable time, would likely change the answer.`;
  }
  if (inputs.budgetReality === "stretch") {
    return "The logic leans one way, but the budget side is close enough that a modest price change could move this into a different recommendation.";
  }
  return `At roughly ${formatCurrency(
    scored.effectiveHourlyCost,
  )} per hour saved, this depends a lot on whether the time back would actually feel usable in your week.`;
}

export function evaluateOutsourceDecision(inputs: OutsourceFormState): OutsourceDecisionResult {
  const scored = scoreOutsource(inputs);
  const { state, savedTimeHours, effectiveHourlyCost, coordinationHours } = scored;
  const littleTimeBack = savedTimeHours < T.minUsefulTimeBack;

  const rationale = [
    `Doing it yourself still takes about ${formatHours(inputs.diyHours)} each time.`,
    littleTimeBack
      ? "After handoff admin, there is almost no time back."
      : `After handoff admin, the realistic time back is closer to ${formatHours(savedTimeHours)}.`,
    littleTimeBack
      ? `At ${formatCurrency(inputs.outsourceCost)}, you would be paying for very little time back.`
      : `The current quote works out to about ${formatCurrency(effectiveHourlyCost)} per hour saved.`,
    inputs.timeUsefulness === "yes"
      ? "That saved time looks usable enough to matter in real life."
      : inputs.timeUsefulness === "somewhat"
        ? "Some of the time back looks useful, but not all of it."
        : "The time back does not look very reclaimable, which weakens the case for paying to save it.",
    inputs.personalValue === "hate-it"
      ? "You do not seem to get much personal value from doing this yourself."
      : inputs.personalValue === "neutral"
        ? "This task seems emotionally neutral, so practical tradeoffs matter more."
        : "Doing this yourself appears to carry some real personal value.",
  ];

  const opportunityCostSummary =
    state === "keep-doing-it-yourself"
      ? `Keeping it yourself still uses about ${formatHours(inputs.diyHours)}. ${summarizeOpportunityAllocation(
          inputs.priorities,
          inputs.diyHours,
          "spent",
        )}`
      : summarizeOpportunityAllocation(inputs.priorities, savedTimeHours, "reclaimed");

  return {
    mode: "outsource",
    inputs,
    comparisonScore: scored.practicalScore,
    outsourceCostTotal: inputs.outsourceCost,
    savedTimeHours,
    priorities: inputs.priorities,
    recommendationState: state,
    recommendation: LABELS[state],
    summary: SUMMARIES[state],
    insightSummary: getInsight(state, inputs, savedTimeHours),
    rationale,
    breakdown: {
      unit: "points",
      lines: scored.lines.filter((line) => line.value !== 0),
      zeroLines: scored.lines.filter((line) => line.value === 0).map((line) => line.label),
      total: {
        label: "Practical score",
        value: scored.practicalScore,
        display: formatSignedPoints(scored.practicalScore),
      },
      note: `${T.outsourceMinScore}+ leans toward outsourcing; ${T.keepMaxScore} or lower leans toward keeping it. Hard stops (very little time back, an unrealistic budget, high trust or quality risk) override the score.`,
    },
    flipPoints: getFlipPoints(inputs),
    lenses: [
      {
        label: "Practical reality",
        summary: `${inputs.frequency === "recurring" ? "Recurring" : "Limited"} burden with ${inputs.handoffFriction} handoff overhead and ${inputs.qualityRisk} mismatch risk.`,
      },
      {
        label: "Psychological fit",
        summary:
          inputs.personalValue === "hate-it"
            ? "This looks like draining maintenance, not meaningful DIY."
            : inputs.personalValue === "neutral"
              ? "This is mostly a practical decision rather than an identity one."
              : "There is some non-economic value in keeping this in your own hands.",
      },
      {
        label: "Feasibility",
        summary:
          inputs.budgetReality === "not-realistic"
            ? "Budget is the main constraint right now."
            : inputs.trustBarrier === "high"
              ? "Trust or privacy concerns make full outsourcing weak."
              : "No major hard blocker is showing up.",
      },
    ],
    netMoneyEstimate: {
      label: "Budget fit",
      value: inputs.budgetReality === "easy" ? 2 : inputs.budgetReality === "stretch" ? 1 : 0,
      display:
        inputs.budgetReality === "easy"
          ? "Comfortable"
          : inputs.budgetReality === "stretch"
            ? "A stretch"
            : "Not realistic",
      context: `At the current quote of ${formatCurrency(inputs.outsourceCost)}.`,
    },
    netTimeEstimate: {
      label: "Real time back",
      value: savedTimeHours,
      display: formatSignedHours(savedTimeHours),
      context: `After ${formatHours(coordinationHours)} of handoff work.`,
    },
    opportunityCostSummary,
    sensitivityNote: getSensitivityNote(inputs, scored),
    confidence: scored.confidence,
  };
}
