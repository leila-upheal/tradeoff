import { HourlyFromSalary } from "@/components/HourlyFromSalary";
import { PriorityAllocator } from "@/components/PriorityAllocator";
import { FieldWrapper } from "@/components/ui/FieldWrapper";
import { NumericField } from "@/components/ui/NumericField";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { DealSearchFormState } from "@/lib/form-types";
import { NUMERIC_LIMITS } from "@/lib/limits";
import { getNumericError, getSavingsVsPriceError } from "@/lib/validation";

type DealSearchFormProps = {
  value: DealSearchFormState;
  priorityError?: string;
  onChange: <K extends keyof DealSearchFormState>(
    key: K,
    value: DealSearchFormState[K],
  ) => void;
};

export function DealSearchForm({
  value,
  priorityError,
  onChange,
}: DealSearchFormProps) {
  const productPriceError = getNumericError(value.productPrice, "Product price", NUMERIC_LIMITS.productPrice);
  const likelySavingsError =
    getNumericError(value.likelySavings, "Likely savings", NUMERIC_LIMITS.likelySavings) ??
    getSavingsVsPriceError(value.likelySavings, value.productPrice);
  const searchHoursError = getNumericError(value.searchHours, "Search time", NUMERIC_LIMITS.searchHours);
  const hourlyValueError = getNumericError(value.hourlyTimeValue, "Hourly value", NUMERIC_LIMITS.hourlyTimeValue);

  return (
    <>
      <div className="grid gap-4 rounded-[24px] border border-line/70 bg-white/58 p-4 sm:grid-cols-2 sm:p-5">
        <FieldWrapper
          label="Product price"
          hint="Use the current price you would pay if you stopped searching now."
          error={productPriceError}
          inputId="product-price">
          <NumericField
            id="product-price"
            min={0}
            max={NUMERIC_LIMITS.productPrice}
            step={1}
            placeholder="240"
            value={value.productPrice}
            onChange={(nextValue) => onChange("productPrice", nextValue)}
            prefix="$"
            invalid={Boolean(productPriceError)}
          />
        </FieldWrapper>

        <FieldWrapper
          label="Likely additional savings"
          hint="What you realistically think more searching might save."
          error={likelySavingsError}
          inputId="likely-savings">
          <NumericField
            id="likely-savings"
            min={0}
            max={NUMERIC_LIMITS.likelySavings}
            step={1}
            placeholder="25"
            value={value.likelySavings}
            onChange={(nextValue) => onChange("likelySavings", nextValue)}
            prefix="$"
            invalid={Boolean(likelySavingsError)}
          />
        </FieldWrapper>
      </div>

      <div className="grid gap-4 rounded-[24px] border border-line/70 bg-white/58 p-4 sm:grid-cols-2 sm:p-5">
        <FieldWrapper
          label="Additional search time"
          hint="How much more time you expect to spend looking."
          error={searchHoursError}
          inputId="search-hours">
          <NumericField
            id="search-hours"
            min={0}
            max={NUMERIC_LIMITS.searchHours}
            step={0.25}
            placeholder="0.5"
            value={value.searchHours}
            onChange={(nextValue) => onChange("searchHours", nextValue)}
            suffix="hrs"
            invalid={Boolean(searchHoursError)}
          />
        </FieldWrapper>

        <FieldWrapper
          label="Hourly time value"
          hint="If you're stuck, ask: what would someone have to pay me to spend an hour on a mildly annoying task outside work?"
          error={hourlyValueError}
          inputId="hourly-value">
          <NumericField
            id="hourly-value"
            min={0}
            max={NUMERIC_LIMITS.hourlyTimeValue}
            step={1}
            placeholder="50"
            value={value.hourlyTimeValue}
            onChange={(nextValue) => onChange("hourlyTimeValue", nextValue)}
            prefix="$"
            suffix="/hr"
            invalid={Boolean(hourlyValueError)}
          />
          <HourlyFromSalary onApply={(hourly) => onChange("hourlyTimeValue", hourly)} />
        </FieldWrapper>
      </div>

      <div className="grid gap-4 rounded-[24px] border border-line/70 bg-white/58 p-4 sm:grid-cols-2 sm:p-5">
        <FieldWrapper
          label="Urgency"
          hint="How costly it feels to delay the purchase."
        >
          <SegmentedControl
            value={value.urgency}
            onChange={(nextValue) => onChange("urgency", nextValue)}
            options={[
              { value: "low", label: "Low" },
              { value: "medium", label: "Medium" },
              { value: "high", label: "High" },
            ]}
          />
        </FieldWrapper>

        <FieldWrapper
          label="Do you enjoy deal hunting?"
          hint="Enjoyment matters a little, but it should not overpower time cost."
        >
          <SegmentedControl
            value={value.dealEnjoyment}
            onChange={(nextValue) => onChange("dealEnjoyment", nextValue)}
            options={[
              { value: "hate-it", label: "Hate it" },
              { value: "neutral", label: "Neutral" },
              { value: "enjoy-it", label: "Enjoy it" },
            ]}
          />
        </FieldWrapper>
      </div>

      <FieldWrapper
        label="Where do you most want more time?"
        hint="Assign all 5 shares. The search time is split in these proportions to show what it trades away."
      >
        <PriorityAllocator
          value={value.priorities}
          onChange={(nextValue) => onChange("priorities", nextValue)}
          error={priorityError}
        />
      </FieldWrapper>
    </>
  );
}
