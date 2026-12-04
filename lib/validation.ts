import type {
  DealSearchFormState,
  OutsourceFormState,
  PriorityAllocation,
} from "@/lib/form-types";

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

export function getNumericError(value: number, label: string) {
  if (!Number.isFinite(value)) {
    return `${label} needs a number.`;
  }

  if (value < 0) {
    return `${label} can't be negative.`;
  }

  return undefined;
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
      isNonNegativeNumber(formState.diyHours) &&
      isNonNegativeNumber(formState.outsourceCost);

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
    isNonNegativeNumber(formState.productPrice) &&
    isNonNegativeNumber(formState.likelySavings) &&
    isNonNegativeNumber(formState.searchHours) &&
    isNonNegativeNumber(formState.hourlyTimeValue) &&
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
