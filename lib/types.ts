export type DecisionMode = "outsource" | "deal-search";

export type OutsourcePresetId = "house-cleaning" | "lawn-care" | "grocery-delivery" | "laundry";
export type DealPresetId = "deal-shopping" | "appliance" | "flight";
export type PresetId = OutsourcePresetId | DealPresetId;

export type ModeOption = {
  id: DecisionMode;
  label: string;
  description: string;
};

export type PresetOption = {
  id: PresetId;
  mode: DecisionMode;
  label: string;
  summary: string;
};
