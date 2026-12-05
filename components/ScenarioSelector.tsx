import { getPresetsForMode } from "@/lib/constants";
import type { DecisionMode, PresetId } from "@/lib/types";

type ScenarioSelectorProps = {
  mode: DecisionMode;
  activePreset: PresetId;
  onSelect: (presetId: PresetId) => void;
};

export function ScenarioSelector({ mode, activePreset, onSelect }: ScenarioSelectorProps) {
  const presets = getPresetsForMode(mode);

  return (
    <div
      role="group"
      aria-label="Scenarios"
      className={`mt-5 grid gap-3 sm:grid-cols-2 ${presets.length >= 4 ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}
    >
      {presets.map((option) => {
        const isActive = option.id === activePreset;

        return (
          <button
            key={option.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(option.id)}
            className={`rounded-[18px] border p-4 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-4 ${
              isActive
                ? "border-accent bg-accent-soft ring-1 ring-accent focus-visible:ring-4 focus-visible:ring-accent/25"
                : "border-line bg-white hover:border-accent/40 hover:bg-[#faf8ff] focus-visible:ring-accent/15"
            }`}
          >
            <div className="space-y-2">
              <p className="text-sm font-semibold text-ink">{option.label}</p>
              <p className="text-sm leading-6 text-ink/65">{option.summary}</p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
