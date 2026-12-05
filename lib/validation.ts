import type {
  DealSearchFormState,
  OutsourceFormState,
  PriorityAllocation,
} from "@/lib/form-types";
import { NUMERIC_LIMITS, type NumericFieldKey } from "@/lib/limits";

export type ReadinessCheck = {
  label: string;
  valid: boolean;
};

export type ResultReadiness = {
  isReady: boolean;
  missing: ReadinessCheck[];
};

export function countAllocatedPriorityHours(priorities: PriorityAllocation) {
  return Object.values(priorities).reduce((sum, hours) => sum + hours, 0);
}

export function isNonNegativeNumber(value: number) {
  return Number.isFinite(value) && value >= 0;
}

export function getNumericError(value: number, label: string, max?: number) {
  if (!Number.isFinite(value)) {
    return `${label} needs a number.`;
  }

  if (value < 0) {
    return `${label} can't be negative.`;
  }

  if (max !== undefined && value > max) {
    return `${label} looks too high. The most this accepts is ${max.toLocaleString("en-US")}.`;
  }

  return undefined;
}

export function isWithinLimit(value: number, key: NumericFieldKey) {
  return isNonNegativeNumber(value) && value <= NUMERIC_LIMITS[key];
}

export function getPriorityAllocationError(totalShares: number, targetShares = 5) {
  return totalShares === targetShares
    ? undefined
    : `Assign all ${targetShares} shares. You've assigned ${totalShares}.`;
}

export function getSavingsVsPriceError(likelySavings: number, productPrice: number) {
  return Number.isFinite(likelySavings) &&
    Number.isFinite(productPrice) &&
    likelySavings > productPrice
    ? "Likely savings can't be more than the product price."
    : undefined;
}

export function getResultReadiness(
  formState: OutsourceFormState | DealSearchFormState,
  priorityHours: number,
): ResultReadiness {
  const sharedChecks: ReadinessCheck[] = [
    {
      label: "Assign all 5 shares across your priorities",
      valid: priorityHours === 5,
    },
  ];

  if (formState.mode === "outsource") {
    const hasCoreInputs =
      isWithinLimit(formState.diyHours, "diyHours") &&
      isWithinLimit(formState.outsourceCost, "outsourceCost");

    return {
      isReady: sharedChecks.every((item) => item.valid) && hasCoreInputs,
      missing: [
        ...sharedChecks,
        {
          label: "Add realistic time and cost inputs",
          valid: hasCoreInputs,
        },
      ],
    };
  }

  const hasCoreInputs =
    isWithinLimit(formState.productPrice, "productPrice") &&
    isWithinLimit(formState.likelySavings, "likelySavings") &&
    isWithinLimit(formState.searchHours, "searchHours") &&
    isWithinLimit(formState.hourlyTimeValue, "hourlyTimeValue") &&
    !getSavingsVsPriceError(formState.likelySavings, formState.productPrice);

  return {
    isReady: sharedChecks.every((item) => item.valid) && hasCoreInputs,
    missing: [
      ...sharedChecks,
      {
        label: "Add realistic price, savings, search time, and hourly value inputs",
        valid: hasCoreInputs,
      },
    ],
  };
}
