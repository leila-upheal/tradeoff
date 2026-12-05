import type { DealSearchFormState } from "@/lib/form-types";
import type { DealSearchDecisionResult, DecisionConfidence } from "@/lib/decision-types";

import { summarizeOpportunityAllocation } from "./allocation";
import {
  DEAL_ENJOYMENT_HOURS,
  DEAL_THRESHOLDS as T,
  DIMINISHING_SAVINGS_BANDS,
  lookupBand,
  QUICK_SEARCH_SHARE_BANDS,
  URGENCY_HOURS,
} from "./constants";
import { findNearestFlips } from "./flip";
import { formatCurrency, formatHours, formatSignedCurrency, formatSignedHours } from "./format";

export type DealState = "keep-searching" | "quick-search" | "stop-searching";

const LABELS: Record<DealState, string> = {
  "keep-searching": "Keep searching a bit longer",
  "quick-search": "Do a quick search, then stop",
  "stop-searching": "Stop searching",
};

function getConfidence(value: number, closeCall: number): DecisionConfidence {
  const absolute = Math.abs(value);
  if (absolute < closeCall) return "low";
  if (absolute < closeCall * 2.2) return "medium";
  return "high";
}

/** Pure scoring: no wording. Used by the result builder and the flip search. */
export function scoreDealSearch(inputs: DealSearchFormState) {
  const hourly = inputs.hourlyTimeValue;
  const searchTimeCost = inputs.searchHours * hourly;
  // Savings decay on purpose as the search drags on: later minutes find less.
  const adjustedSavings = inputs.likelySavings * lookupBand(DIMINISHING_SAVINGS_BANDS, inputs.searchHours);
  const delayCost = URGENCY_HOURS[inputs.urgency] * hourly * Math.min(inputs.searchHours, T.maxDelayHours);
  const enjoymentAdjustment = DEAL_ENJOYMENT_HOURS[inputs.dealEnjoyment] * hourly;
  const expectedValue = adjustedSavings - searchTimeCost - delayCost + enjoymentAdjustment;

  const quickSearchHours = inputs.urgency === "high" ? T.quickSearchUrgentHours : T.quickSearchHours;
  const quickSearchSavings = inputs.likelySavings * lookupBand(QUICK_SEARCH_SHARE_BANDS, inputs.searchHours);
  const quickSearchExpectedValue =
    quickSearchSavings -
    quickSearchHours * hourly -
    URGENCY_HOURS[inputs.urgency] * hourly * quickSearchHours +
    enjoymentAdjustment;

  const closeCall = Math.max(T.closeCallMin, hourly * T.closeCallHourlyShare);

  // Zero planned search time can't mean "keep searching".
  const shouldKeepSearching =
    expectedValue >= T.keepSearchingMinValue &&
    inputs.searchHours > 0 &&
    inputs.searchHours <= T.keepSearchingMaxHours;
  const shouldQuickSearch =
    !shouldKeepSearching &&
    quickSearchExpectedValue > T.quickSearchMinValue &&
    (expectedValue < T.keepSearchingMinValue ||
      inputs.searchHours > T.quickSearchLongPlanHours ||
      inputs.searchHours === 0);

  const state: DealState = shouldKeepSearching
    ? "keep-searching"
    : shouldQuickSearch
      ? "quick-search"
      : "stop-searching";

  return {
    searchTimeCost,
    adjustedSavings,
    delayCost,
    enjoymentAdjustment,
    expectedValue,
    quickSearchHours,
    quickSearchSavings,
    quickSearchExpectedValue,
    closeCall,
    state,
    confidence: getConfidence(expectedValue, closeCall),
  };
}

function getFlipPoints(inputs: DealSearchFormState) {
  const messages: string[] = [];
  const savingsMax = Math.max(inputs.productPrice, inputs.likelySavings);
  const savings = findNearestFlips(inputs.likelySavings, { min: 0, max: savingsMax, step: 1 }, (value) =>
    scoreDealSearch({ ...inputs, likelySavings: value }).state,
  );
  const hourly = findNearestFlips(inputs.hourlyTimeValue, { min: 0, max: 300, step: 1 }, (value) =>
    scoreDealSearch({ ...inputs, hourlyTimeValue: value }).state,
  );

  if (savings.above) {
    messages.push(
      `If you expect to save ${formatCurrency(savings.above.value)} or more, this becomes “${LABELS[savings.above.state]}.”`,
    );
  }
  if (savings.below) {
    messages.push(
      `If likely savings drop to ${formatCurrency(savings.below.value)} or less, it becomes “${LABELS[savings.below.state]}.”`,
    );
  }
  if (hourly.below) {
    messages.push(
      `If your time were worth ${formatCurrency(hourly.below.value)}/hour or less, it becomes “${LABELS[hourly.below.state]}.”`,
    );
  } else if (hourly.above) {
    messages.push(
      `If your time were worth ${formatCurrency(hourly.above.value)}/hour or more, it becomes “${LABELS[hourly.above.state]}.”`,
    );
  }

  return messages;
}

function getInsight(inputs: DealSearchFormState, scored: ReturnType<typeof scoreDealSearch>, recommendedSearchHours: number) {
  const { expectedValue, closeCall, searchTimeCost, adjustedSavings } = scored;

  if (Math.abs(expectedValue) < closeCall) {
    return "This is close enough that your own tolerance for more searching matters most.";
  }
  if (expectedValue < -closeCall && searchTimeCost > adjustedSavings && inputs.hourlyTimeValue >= 40) {
    return "You may be spending too much time for the savings left here.";
  }
  if (recommendedSearchHours > 0 && recommendedSearchHours <= 0.25 && adjustedSavings > 0) {
    return "There may still be a little value left here, but this looks like a quick check, not a long search.";
  }
  if (expectedValue < -closeCall && inputs.urgency === "high" && inputs.dealEnjoyment !== "enjoy-it") {
    return "Urgency matters more here than saving a little more.";
  }
  return undefined;
}

function getSensitivityNote(scored: ReturnType<typeof scoreDealSearch>, hourly: number) {
  const { expectedValue, closeCall } = scored;
  if (Math.abs(expectedValue) > closeCall * 1.5) return undefined;

  const savingsSwing = Math.max(5, Math.round(Math.abs(expectedValue)));
  const timeSwing = Math.max(0.25, Math.round((Math.abs(expectedValue) / Math.max(hourly, 1)) * 4) / 4);

  return `This is close. Another ${formatCurrency(savingsSwing)} of likely savings, or about ${formatHours(
    timeSwing,
  )} more or less search time, could flip the recommendation.`;
}

export function evaluateDealSearchDecision(inputs: DealSearchFormState): DealSearchDecisionResult {
  const scored = scoreDealSearch(inputs);
  const { state } = scored;

  const recommendedSearchHours =
    state === "keep-searching" ? inputs.searchHours : state === "quick-search" ? scored.quickSearchHours : 0;
  const recommendedSavings =
    state === "keep-searching" ? scored.adjustedSavings : state === "quick-search" ? scored.quickSearchSavings : 0;
  const percentOfPrice = (amount: number) =>
    inputs.productPrice > 0 ? Math.round((amount / inputs.productPrice) * 100) : undefined;
  const savingsShare = percentOfPrice(inputs.likelySavings);

  const summary =
    state === "keep-searching"
      ? `There may still be enough here to justify roughly ${formatHours(inputs.searchHours)} more, but probably not much beyond that.`
      : state === "quick-search"
        ? "A brief search is reasonable. Beyond that, the likely return starts to fall below the value of your time."
        : "The savings likely are not large enough to justify more searching.";

  const rationale = [
    savingsShare !== undefined
      ? `The likely savings of ${formatCurrency(inputs.likelySavings)} are about ${savingsShare}% of the ${formatCurrency(inputs.productPrice)} price.`
      : `The likely savings are about ${formatCurrency(inputs.likelySavings)}.`,
    `Those savings compress to about ${formatCurrency(scored.adjustedSavings)} after a simple diminishing-returns rule for longer searches.`,
    `The search itself costs about ${formatCurrency(scored.searchTimeCost)} at the hourly value you gave your time.`,
    `Delay adds about ${formatCurrency(scored.delayCost)} here, which matters more when the purchase feels urgent.`,
    inputs.dealEnjoyment === "enjoy-it"
      ? "Enjoying deal hunting helps a little, but not enough to outweigh time cost on its own."
      : inputs.dealEnjoyment === "hate-it"
        ? "Disliking deal hunting weakens the case for more searching."
        : "This mostly comes down to time and savings.",
  ];

  const recommendedShare = percentOfPrice(recommendedSavings);

  return {
    mode: "deal-search",
    inputs,
    expectedValue: scored.expectedValue,
    adjustedSavings: scored.adjustedSavings,
    quickSearchExpectedValue: scored.quickSearchExpectedValue,
    recommendedSearchHours,
    priorities: inputs.priorities,
    recommendationState: state,
    recommendation: LABELS[state],
    summary,
    insightSummary: getInsight(inputs, scored, recommendedSearchHours),
    rationale,
    breakdown: {
      unit: "dollars",
      lines: [
        { label: "Likely savings, after diminishing returns", value: scored.adjustedSavings },
        { label: "Your search time", value: -scored.searchTimeCost, detail: `${formatHours(inputs.searchHours)} at ${formatCurrency(inputs.hourlyTimeValue)}/hour` },
        { label: "Cost of waiting", value: -scored.delayCost, detail: `${inputs.urgency} urgency` },
        { label: "Enjoyment of the hunt", value: scored.enjoymentAdjustment, detail: inputs.dealEnjoyment.replace("-", " ") },
      ].filter((line) => Math.round(line.value) !== 0),
      zeroLines: [],
      total: {
        label: "Net value of the planned search",
        value: scored.expectedValue,
        display: formatSignedCurrency(scored.expectedValue),
      },
      note: `Above ${formatCurrency(T.keepSearchingMinValue)} (for searches of ${formatHours(T.keepSearchingMaxHours)} or less) means keep going. Otherwise a quick ${formatHours(scored.quickSearchHours)} check is suggested if it still nets more than ${formatCurrency(T.quickSearchMinValue)}.`,
    },
    flipPoints: getFlipPoints(inputs),
    netMoneyEstimate: {
      label: recommendedSearchHours > 0 ? "Likely savings still on the table" : "Likely savings",
      value: recommendedSavings,
      display: formatSignedCurrency(recommendedSavings),
      context:
        recommendedSavings > 0 && recommendedShare !== undefined
          ? `About ${recommendedShare}% of the price.`
          : undefined,
    },
    netTimeEstimate: {
      label: recommendedSearchHours > 0 ? "Time the recommendation asks for" : "Time kept by stopping",
      value: recommendedSearchHours > 0 ? -recommendedSearchHours : inputs.searchHours,
      display: formatSignedHours(recommendedSearchHours > 0 ? -recommendedSearchHours : inputs.searchHours),
    },
    opportunityCostSummary:
      recommendedSearchHours > 0
        ? summarizeOpportunityAllocation(inputs.priorities, recommendedSearchHours, "spent")
        : summarizeOpportunityAllocation(inputs.priorities, inputs.searchHours, "preserved"),
    sensitivityNote: getSensitivityNote(scored, inputs.hourlyTimeValue),
    stoppingRule:
      recommendedSearchHours > 0
        ? `Cap the search at about ${formatHours(recommendedSearchHours)}. Beyond that, the likely return drops below what your time is worth.`
        : "If a better option does not appear in the next 10 to 15 minutes, stop and buy.",
    confidence: scored.confidence,
  };
}
