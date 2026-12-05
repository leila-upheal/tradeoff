export type Flip<T> = { value: number; state: T };

/**
 * Walks outward from `current` along a grid of candidate values and returns the
 * nearest value below and above where the recommendation changes.
 */
export function findNearestFlips<T>(
  current: number,
  { min, max, step }: { min: number; max: number; step: number },
  stateAt: (value: number) => T,
): { below?: Flip<T>; above?: Flip<T> } {
  const base = stateAt(current);
  const result: { below?: Flip<T>; above?: Flip<T> } = {};
  const snap = (value: number) => Math.round(value / step) * step;

  for (let value = snap(current) - step; value >= min; value = snap(value - step)) {
    if (value >= current) continue;
    const state = stateAt(value);
    if (state !== base) {
      result.below = { value, state };
      break;
    }
  }

  for (let value = snap(current) + step; value <= max; value = snap(value + step)) {
    if (value <= current) continue;
    const state = stateAt(value);
    if (state !== base) {
      result.above = { value, state };
      break;
    }
  }

  return result;
}
