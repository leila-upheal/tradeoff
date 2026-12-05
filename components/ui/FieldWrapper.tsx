import { useId } from "react";
import type { ReactNode } from "react";

type FieldWrapperProps = {
  label: string;
  hint?: string;
  error?: string;
  optionalNote?: string;
  /** Set for a single text/number input so the label is tied to it via htmlFor. */
  inputId?: string;
  children: ReactNode;
};

// A <label> wrapped around buttons forwards clicks on the question text to the
// first button inside it, which silently changed answers. Only real inputs get
// a <label htmlFor>; button groups get role="group" with aria-labelledby.
export function FieldWrapper({
  label,
  hint,
  error,
  optionalNote,
  inputId,
  children,
}: FieldWrapperProps) {
  const labelId = useId();
  const hintId = useId();

  return (
    <div
      className="flex flex-col gap-3"
      role={inputId ? undefined : "group"}
      aria-labelledby={inputId ? undefined : labelId}
      aria-describedby={hint || error ? hintId : undefined}
    >
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-3">
          {inputId ? (
            <label id={labelId} htmlFor={inputId} className="text-sm font-semibold text-ink">
              {label}
            </label>
          ) : (
            <span id={labelId} className="text-sm font-semibold text-ink">
              {label}
            </span>
          )}
          {optionalNote ? (
            <span className="text-[13px] font-medium uppercase tracking-[0.06em] text-body">
              {optionalNote}
            </span>
          ) : null}
        </div>
        <div id={hintId} className="space-y-1.5">
          {hint ? <p className="text-sm leading-6 text-ink/62">{hint}</p> : null}
          {error ? <p className="text-sm leading-6 text-[#b42318]">{error}</p> : null}
        </div>
      </div>
      {children}
    </div>
  );
}
