import type { ModeOption, PresetOption } from "@/lib/types";

export const MODE_OPTIONS: ModeOption[] = [
  {
    id: "outsource",
    label: "Do it myself or outsource?",
    description: "Compare doing it yourself with paying someone else.",
  },
  {
    id: "deal-search",
    label: "Should I keep searching for a better deal?",
    description: "Check whether more searching is worth the time.",
  },
];

export const PRESET_OPTIONS: PresetOption[] = [
  {
    id: "house-cleaning",
    mode: "outsource",
    label: "House cleaning",
    summary: "Recurring cleaning with a meaningful time cost.",
  },
  {
    id: "lawn-care",
    mode: "outsource",
    label: "Lawn care",
    summary: "Routine yard work with weather and upkeep in the mix.",
  },
  {
    id: "grocery-delivery",
    mode: "outsource",
    label: "Grocery shopping vs delivery",
    summary: "Errand time versus delivery fees.",
  },
  {
    id: "laundry",
    mode: "outsource",
    label: "Laundry",
    summary: "A repeating task that takes more time than it seems.",
  },
  {
    id: "deal-shopping",
    mode: "deal-search",
    label: "Shopping for a deal on a product",
    summary: "A product search where more time may or may not pay off.",
  },
  {
    id: "appliance",
    mode: "deal-search",
    label: "Buying an appliance",
    summary: "A big-ticket purchase where prices vary between retailers.",
  },
  {
    id: "flight",
    mode: "deal-search",
    label: "Booking a flight",
    summary: "Fares shift, and waiting has its own risk.",
  },
];

export function getPresetsForMode(mode: PresetOption["mode"]) {
  return PRESET_OPTIONS.filter((option) => option.mode === mode);
}
