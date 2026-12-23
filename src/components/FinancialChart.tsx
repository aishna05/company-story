import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  CurrencyCode,
  FinancialYearSummary,
  SourcedMetric,
} from "../domain/types";
import { EmptyState } from "./EmptyState";
import {
  formatChartCurrency,
  formatCompactChartTick,
} from "../utils/formatters";

interface FinancialChartProps {
  summaries: readonly FinancialYearSummary[];
  currency: CurrencyCode;
}

interface ChartPoint {
  financialYear: string;
  shortYear: string;
  value: number | null;
  sourceFilingIds: readonly string[];
}

interface ChartPanelProps {
  title: string;
  description: string;
  data: readonly ChartPoint[];
  currency: CurrencyCode;
  scale: "lakh" | "crore";
  color: string;
  negativeColor?: string;
  id: string;
}

function chartPoints(
  summaries: readonly FinancialYearSummary[],
  metric: (summary: FinancialYearSummary) => SourcedMetric,
): ChartPoint[] {
  return summaries.map((summary) => ({
    financialYear: summary.financialYear,
    shortYear: summary.financialYear.replace(/^FY\s+/, "").replace("-", "–"),
    value: metric(summary).value,
    sourceFilingIds: metric(summary).sourceFilingIds,
  }));
}

function ChartSources({ data }: { data: readonly ChartPoint[] }) {
  return (
    <details className="mt-3 border-t border-forest/10 pt-3 text-xs text-forest/55">
      <summary className="w-fit cursor-pointer rounded-sm font-medium outline-none hover:text-forest focus-visible:ring-2 focus-visible:ring-gold">
        View source filings
      </summary>
      <ul className="mt-2 space-y-1.5">
        {data.map((point) => (
          <li key={point.financialYear} className="flex flex-wrap gap-x-2">
            <span className="font-medium text-forest/70">
              {point.financialYear}
            </span>
            {point.sourceFilingIds.length > 0 ? (
              <code className="break-all">{point.sourceFilingIds.join(", ")}</code>
            ) : (
              <span>Source unavailable</span>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}

function ChartPanel({
  title,
  description,
  data,
  currency,
  scale,
  color,
  negativeColor,
  id,
}: ChartPanelProps) {
  const hasValues = data.some((point) => point.value !== null);
  const accessibleDescription = data
    .map(
      (point) =>
        `${point.financialYear}: ${formatChartCurrency(point.value, currency, scale)}`,
    )
    .join("; ");

  return (
    <figure
      aria-labelledby={`${id}-title`}
      className="min-w-0 border-t border-forest/10 pt-5 first:border-t-0 first:pt-0 sm:first:border-t sm:first:pt-5"
    >
      <figcaption>
        <h3 id={`${id}-title`} className="font-semibold text-forest">
          {title}
        </h3>
        <p className="mt-1 text-xs text-forest/50">{description}</p>
      </figcaption>

      {hasValues ? (
        <div className="mt-3 h-64 min-w-0 sm:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 12, right: 8, bottom: 4, left: 4 }}
              accessibilityLayer
              aria-label={`${title}. ${accessibleDescription}`}
            >
              <CartesianGrid
                vertical={false}
                stroke="#173c3218"
                strokeDasharray="3 5"
              />
              <XAxis
                dataKey="shortYear"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#173c327a", fontSize: 11 }}
                tickMargin={10}
                minTickGap={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#173c327a", fontSize: 11 }}
                tickFormatter={(value: number) =>
                  formatCompactChartTick(value, currency, scale)
                }
                width={64}
              />
              <ReferenceLine y={0} stroke="#173c3255" />
              <Tooltip
                cursor={{ fill: "#173c3208" }}
                labelFormatter={(label) => `FY ${label}`}
                formatter={(value) =>
                  formatChartCurrency(
                    typeof value === "number" ? value : null,
                    currency,
                    scale,
                  )
                }
                contentStyle={{
                  border: "1px solid #173c3220",
                  borderRadius: "8px",
                  color: "#173c32",
                  fontSize: "12px",
                  boxShadow: "0 8px 24px #173c3212",
                }}
              />
              <Bar
                dataKey="value"
                name={title}
                fill={color}
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
                isAnimationActive={false}
              >
                {data.map((point) => (
                  <Cell
                    key={point.financialYear}
                    fill={
                      point.value !== null && point.value < 0 && negativeColor
                        ? negativeColor
                        : color
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="mt-4">
          <EmptyState
            title={`No ${title.toLowerCase()} data`}
            description="Values are unavailable for the financial years shown."
            compact
          />
        </div>
      )}
      <ChartSources data={data} />
    </figure>
  );
}

export function FinancialChart({ summaries, currency }: FinancialChartProps) {
  const revenueData = chartPoints(summaries, (summary) => summary.revenueINR);
  const profitData = chartPoints(summaries, (summary) => summary.netProfitINR);

  return (
    <section
      aria-labelledby="financial-trends-title"
      className="mt-12 rounded-2xl border border-forest/10 bg-white p-5 shadow-[0_8px_28px_rgba(23,60,50,0.035)] sm:p-7"
    >
      <div className="max-w-2xl">
        <p className="eyebrow">Five-year view</p>
        <h2
          id="financial-trends-title"
          className="mt-2 font-serif text-2xl text-forest sm:text-3xl"
        >
          Revenue and profit
        </h2>
        <p className="mt-2 text-sm leading-6 text-forest/60">
          Values use the selected statement for each year. Profit is plotted
          against zero so losses remain visible.
        </p>
      </div>

      {summaries.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No financial years available"
            description="The validated dataset does not contain annual financial summaries."
            compact
          />
        </div>
      ) : (
        <div className="mt-7 grid gap-7 lg:grid-cols-2 lg:gap-8">
          <ChartPanel
            id="revenue-chart"
            title="Revenue"
            description="INR crore · reported revenue"
            data={revenueData}
            currency={currency}
            scale="crore"
            color="#1f5a46"
          />
          <ChartPanel
            id="profit-chart"
            title="Net profit"
            description="INR lakh · negative values indicate a loss"
            data={profitData}
            currency={currency}
            scale="lakh"
            color="#a47d35"
            negativeColor="#a05c4b"
          />
        </div>
      )}
    </section>
  );
}
