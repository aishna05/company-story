import { FileText, TrendingDown, TrendingUp } from "lucide-react";
import type {
  CurrencyCode,
  FinancialYearSummary,
} from "../domain/types";
import { formatCompactCurrency } from "../utils/formatters";

interface FinancialSummaryProps {
  latestSummary: FinancialYearSummary | null;
  filingCount: number;
  currency: CurrencyCode;
}

function sourceLabel(sourceFilingIds: readonly string[]): string {
  if (sourceFilingIds.length === 0) return "Source unavailable";
  return `Source${sourceFilingIds.length > 1 ? "s" : ""}: ${sourceFilingIds.join(", ")}`;
}

export function FinancialSummary({
  latestSummary,
  filingCount,
  currency,
}: FinancialSummaryProps) {
  const revenue = latestSummary?.revenueINR;
  const netProfit = latestSummary?.netProfitINR;
  const netProfitIsLoss =
    typeof netProfit?.value === "number" && netProfit.value < 0;

  return (
    <section aria-labelledby="financial-summary-title" className="mt-10 sm:mt-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">At a glance</p>
          <h2
            id="financial-summary-title"
            className="mt-2 font-serif text-2xl text-forest sm:text-3xl"
          >
            Financial summary
          </h2>
        </div>
        {latestSummary && (
          <p className="text-sm font-medium text-forest/55">
            Latest reported year · {latestSummary.financialYear}
          </p>
        )}
      </div>

      <dl className="mt-5 grid border-y border-forest/15 sm:grid-cols-3">
        <div className="py-5 sm:pr-6 sm:py-6">
          <dt className="text-sm font-medium text-forest/60">Revenue</dt>
          <dd className="mt-2 font-serif text-3xl tracking-tight text-forest sm:text-4xl">
            {formatCompactCurrency(revenue?.value ?? null, currency)}
          </dd>
          <dd className="mt-2 break-words text-xs leading-5 text-forest/45">
            {sourceLabel(revenue?.sourceFilingIds ?? [])}
          </dd>
        </div>

        <div className="border-t border-forest/10 py-5 sm:border-l sm:border-t-0 sm:px-6 sm:py-6">
          <dt className="flex items-center gap-2 text-sm font-medium text-forest/60">
            {netProfitIsLoss ? (
              <TrendingDown size={16} aria-hidden="true" className="text-rose-700" />
            ) : (
              <TrendingUp size={16} aria-hidden="true" className="text-forest/55" />
            )}
            Net profit
          </dt>
          <dd
            className={`mt-2 font-serif text-3xl tracking-tight sm:text-4xl ${
              netProfitIsLoss ? "text-rose-800" : "text-forest"
            }`}
          >
            {formatCompactCurrency(netProfit?.value ?? null, currency)}
          </dd>
          <dd className="mt-2 break-words text-xs leading-5 text-forest/45">
            {sourceLabel(netProfit?.sourceFilingIds ?? [])}
          </dd>
        </div>

        <div className="border-t border-forest/10 py-5 sm:border-l sm:px-6 sm:py-6">
          <dt className="flex items-center gap-2 text-sm font-medium text-forest/60">
            <FileText size={16} aria-hidden="true" className="text-gold" />
            Filing records
          </dt>
          <dd className="mt-2 font-serif text-3xl tracking-tight text-forest sm:text-4xl">
            {new Intl.NumberFormat("en-IN").format(filingCount)}
          </dd>
          <dd className="mt-2 text-xs leading-5 text-forest/45">
            Source records retained, including revisions and duplicates
          </dd>
        </div>
      </dl>
    </section>
  );
}
