/** Upper bounds for numeric inputs. Used by validation, inputs and URL parsing. */
export const NUMERIC_LIMITS = {
  diyHours: 24,
  outsourceCost: 100_000,
  productPrice: 1_000_000,
  likelySavings: 1_000_000,
  searchHours: 24,
  hourlyTimeValue: 1_000,
} as const;

export type NumericFieldKey = keyof typeof NUMERIC_LIMITS;
