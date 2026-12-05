export function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatHours(hours: number) {
  const minutes = Math.round((Math.abs(hours) * 60) / 5) * 5;

  if (minutes < 60) {
    return `${minutes} min`;
  }

  // Same 5-minute rounding as the priority split, so totals and parts agree.
  const wholeHours = Math.floor(minutes / 60);
  const extraMinutes = minutes % 60;
  const hourLabel = `${wholeHours} ${wholeHours === 1 ? "hour" : "hours"}`;

  return extraMinutes === 0 ? hourLabel : `${hourLabel} ${extraMinutes} min`;
}

export function formatSignedCurrency(value: number) {
  if (Math.round(value) === 0) {
    return formatCurrency(0);
  }

  return `${value > 0 ? "+" : "-"}${formatCurrency(Math.abs(value))}`;
}

export function formatSignedHours(value: number) {
  if (value === 0) {
    return "0 min";
  }

  return `${value > 0 ? "+" : "-"}${formatHours(Math.abs(value))}`;
}

export function formatSignedPoints(value: number) {
  return value > 0 ? `+${value}` : `${value}`;
}

export function joinWithAnd(parts: string[]) {
  if (parts.length <= 1) {
    return parts[0] ?? "";
  }

  if (parts.length === 2) {
    return `${parts[0]} and ${parts[1]}`;
  }

  return `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`;
}
