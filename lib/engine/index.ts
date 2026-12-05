import type { DealSearchFormState, OutsourceFormState } from "@/lib/form-types";
import type { DecisionResult } from "@/lib/decision-types";

import { evaluateDealSearchDecision } from "./deal-search";
import { evaluateOutsourceDecision } from "./outsource";

export { getPrioritySlices, summarizeOpportunityAllocation } from "./allocation";
export { formatCurrency, formatHours } from "./format";
export { scoreDealSearch } from "./deal-search";
export { scoreOutsource } from "./outsource";

export function evaluateDecision(inputs: OutsourceFormState | DealSearchFormState): DecisionResult {
  return inputs.mode === "outsource"
    ? evaluateOutsourceDecision(inputs)
    : evaluateDealSearchDecision(inputs);
}
