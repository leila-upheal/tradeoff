import { PRIORITY_OPTIONS, type PriorityAllocation } from "@/lib/form-types";

/** Parses "1 hour 15 min" / "40 min" into minutes. */
export function toMinutes(text: string) {
  const hours = text.match(/(\d+) hours?/);
  const minutes = text.match(/(\d+) min/);
  return (hours ? Number(hours[1]) * 60 : 0) + (minutes ? Number(minutes[1]) : 0);
}

/** Small deterministic random generator so failures are reproducible. */
export function seeded(seed = 42) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export function randomPriorities(random: () => number): PriorityAllocation {
  const result = Object.fromEntries(PRIORITY_OPTIONS.map((c) => [c, 0])) as PriorityAllocation;
  for (let i = 0; i < 5; i++) {
    result[PRIORITY_OPTIONS[Math.floor(random() * PRIORITY_OPTIONS.length)]] += 1;
  }
  return result;
}
