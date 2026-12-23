import type { CurrencyCode } from "../domain/types";

type CompactCurrencyScale = "rupee" | "lakh" | "crore";

const currencyScaleValues: Record<
  Exclude<CompactCurrencyScale, "rupee">,
  number
> = {
  lakh: 100_000,
  crore: 10_000_000,
};

function currencySymbol(currency: CurrencyCode): string {
  return (
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 0,
    })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? currency
  );
}

function formatNumber(value: number, maximumFractionDigits = 1): string {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits,
  }).format(value);
}

function compactScaleForAmount(amount: number): CompactCurrencyScale {
  if (amount >= currencyScaleValues.crore) return "crore";
  if (amount >= currencyScaleValues.lakh) return "lakh";
  return "rupee";
}

export function formatCompactCurrency(
  value: number | null,
  currency: CurrencyCode,
): string {
  if (value === null || !Number.isFinite(value)) return "Not reported";

  const absoluteValue = Math.abs(value);
  const scale = compactScaleForAmount(absoluteValue);
  const formattedValue =
    scale === "rupee"
      ? formatNumber(absoluteValue, 0)
      : formatNumber(absoluteValue / currencyScaleValues[scale]);
  const sign = value < 0 ? "−" : "";
  const unit = scale === "rupee" ? "" : ` ${scale}`;

  return `${sign}${currencySymbol(currency)}${formattedValue}${unit}`;
}

export function formatChartCurrency(
  value: number | null,
  currency: CurrencyCode,
  scale: "lakh" | "crore",
): string {
  if (value === null || !Number.isFinite(value)) return "Not reported";

  const sign = value < 0 ? "−" : "";
  const formattedValue = formatNumber(
    Math.abs(value) / currencyScaleValues[scale],
  );
  return `${sign}${currencySymbol(currency)}${formattedValue} ${scale}`;
}

export function formatCompactChartTick(
  value: number,
  currency: CurrencyCode,
  scale: "lakh" | "crore",
): string {
  if (!Number.isFinite(value)) return "";

  const sign = value < 0 ? "−" : "";
  const formattedValue = formatNumber(
    Math.abs(value) / currencyScaleValues[scale],
  );
  return `${sign}${currencySymbol(currency)}${formattedValue}`;
}

export function formatDisplayDate(value: string): string {
  const parsedDate = new Date(`${value}T00:00:00Z`);
  if (
    Number.isNaN(parsedDate.valueOf()) ||
    parsedDate.toISOString().slice(0, 10) !== value
  ) {
    return value;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsedDate);
}
