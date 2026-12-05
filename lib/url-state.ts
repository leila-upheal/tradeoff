import type {
  DealSearchFormState,
  FormStateByMode,
  OutsourceFormState,
  PriorityAllocation,
} from "@/lib/form-types";
import { PRIORITY_OPTIONS } from "@/lib/form-types";
import { NUMERIC_LIMITS, type NumericFieldKey } from "@/lib/limits";
import { isDealPreset, isOutsourcePreset } from "@/lib/presets";
import type { DecisionMode } from "@/lib/types";

export const URL_PARAM = "s";
export const STORAGE_KEY = "tradeoff:v1";

const ENUMS = {
  frequency: ["one-time", "occasional", "recurring"],
  handoffFriction: ["low", "medium", "high"],
  trustBarrier: ["none", "some", "high"],
  qualityRisk: ["low", "medium", "high"],
  personalValue: ["hate-it", "neutral", "enjoy-it", "would-miss-it"],
  timeUsefulness: ["not-really", "somewhat", "yes"],
  budgetReality: ["easy", "stretch", "not-realistic"],
  splitPotential: ["no", "yes"],
  urgency: ["low", "medium", "high"],
  dealEnjoyment: ["hate-it", "neutral", "enjoy-it"],
} as const;

type Raw = Record<string, unknown>;

function toBase64Url(text: string) {
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string) {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/");
  return atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
}

function readNumber(raw: Raw, key: NumericFieldKey) {
  const value = raw[key];
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= NUMERIC_LIMITS[key]
    ? value
    : undefined;
}

function readEnum<K extends keyof typeof ENUMS>(raw: Raw, key: K) {
  const value = raw[key];
  return (ENUMS[key] as readonly string[]).includes(value as string)
    ? (value as (typeof ENUMS)[K][number])
    : undefined;
}

function readPriorities(raw: Raw): PriorityAllocation | undefined {
  const value = raw.priorities;
  if (!value || typeof value !== "object") return undefined;
  const result = {} as PriorityAllocation;
  for (const category of PRIORITY_OPTIONS) {
    const shares = (value as Raw)[category];
    if (!Number.isInteger(shares) || (shares as number) < 0 || (shares as number) > 5) return undefined;
    result[category] = shares as number;
  }
  return result;
}

/** Validates untrusted data (URL or storage). Returns undefined if anything is off. */
export function parseForm(raw: unknown): OutsourceFormState | DealSearchFormState | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const data = raw as Raw;
  const priorities = readPriorities(data);
  if (!priorities) return undefined;

  if (data.mode === "outsource" && typeof data.presetId === "string" && isOutsourcePreset(data.presetId)) {
    const form: OutsourceFormState = {
      mode: "outsource",
      presetId: data.presetId,
      diyHours: readNumber(data, "diyHours")!,
      outsourceCost: readNumber(data, "outsourceCost")!,
      frequency: readEnum(data, "frequency")!,
      handoffFriction: readEnum(data, "handoffFriction")!,
      trustBarrier: readEnum(data, "trustBarrier")!,
      qualityRisk: readEnum(data, "qualityRisk")!,
      personalValue: readEnum(data, "personalValue")!,
      timeUsefulness: readEnum(data, "timeUsefulness")!,
      budgetReality: readEnum(data, "budgetReality")!,
      splitPotential: readEnum(data, "splitPotential")!,
      priorities,
    };
    return Object.values(form).some((value) => value === undefined) ? undefined : form;
  }

  if (data.mode === "deal-search" && typeof data.presetId === "string" && isDealPreset(data.presetId)) {
    const form: DealSearchFormState = {
      mode: "deal-search",
      presetId: data.presetId,
      productPrice: readNumber(data, "productPrice")!,
      likelySavings: readNumber(data, "likelySavings")!,
      searchHours: readNumber(data, "searchHours")!,
      urgency: readEnum(data, "urgency")!,
      dealEnjoyment: readEnum(data, "dealEnjoyment")!,
      hourlyTimeValue: readNumber(data, "hourlyTimeValue")!,
      priorities,
    };
    return Object.values(form).some((value) => value === undefined) ? undefined : form;
  }

  return undefined;
}

export function encodeForm(form: OutsourceFormState | DealSearchFormState) {
  // Incomplete numbers (a cleared field) are left out rather than shared.
  const clean = Object.fromEntries(
    Object.entries(form).filter(([, value]) => !(typeof value === "number" && !Number.isFinite(value))),
  );
  return toBase64Url(JSON.stringify(clean));
}

export function decodeForm(param: string | null) {
  if (!param) return undefined;
  try {
    return parseForm(JSON.parse(fromBase64Url(param)));
  } catch {
    return undefined;
  }
}

export type StoredState = { mode: DecisionMode; forms: FormStateByMode };

export function parseStoredState(text: string | null, fallback: FormStateByMode): StoredState | undefined {
  if (!text) return undefined;
  try {
    const data = JSON.parse(text) as Raw;
    const forms = (data.forms ?? {}) as Raw;
    const outsource = parseForm(forms.outsource);
    const deal = parseForm(forms["deal-search"]);
    const mode = data.mode === "deal-search" ? "deal-search" : "outsource";
    return {
      mode,
      forms: {
        outsource: outsource?.mode === "outsource" ? outsource : fallback.outsource,
        "deal-search": deal?.mode === "deal-search" ? deal : fallback["deal-search"],
      },
    };
  } catch {
    return undefined;
  }
}
