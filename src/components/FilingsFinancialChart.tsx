import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { FinancialYearSummary } from "../domain/filingsTypes";
import { useSeen } from "../motion/useSeen";
import { EmptyState } from "./EmptyState";

interface FilingsFinancialChartProps {
  summaries: readonly FinancialYearSummary[];
}

function formatChartAmount(value: number, unit: "crore" | "lakh"): string {
  return `₹${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 4,
  }).format(value)} ${unit}`;
}

export function FilingsFinancialChart({
  summaries,
}: FilingsFinancialChartProps) {
  const { ref, seen } = useSeen<HTMLElement>();
  const { ref: revenueRef, seen: revenueSeen } = useSeen<HTMLDivElement>();
  const { ref: profitRef, seen: profitSeen } = useSeen<HTMLDivElement>();
  const revenueData = summaries.map((summary) => ({
    year: summary.financialYear,
    reported:
      summary.revenueINR === null ? null : summary.revenueINR / 10_000_000,
    assumption:
      summary.alternativeRevenueINR === null
        ? null
        : summary.alternativeRevenueINR / 10_000_000,
  }));
  const profitData = summaries.map((summary) => ({
    year: summary.financialYear,
    value: summary.profitINR === null ? null : summary.profitINR / 100_000,
  }));
  const hasRevenue = revenueData.some((point) => point.reported !== null);
  const hasProfit = profitData.some((point) => point.value !== null);
  const hasAssumption = revenueData.some((point) => point.assumption !== null);

  return (
    <section
      ref={ref}
      data-seen={seen}
      aria-labelledby="filings-trends-title"
      className="story-card mt-10 rounded-2xl border border-forest/10 bg-white p-5 shadow-[0_8px_28px_rgba(41,37,64,0.05)] sm:mt-12 sm:p-7"
    >
      <div className="max-w-2xl">
        <p className="eyebrow">Financial record</p>
        <h2
          id="filings-trends-title"
          className="mt-2 font-sans text-2xl font-semibold text-forest sm:text-3xl"
        >
          Revenue and profit
        </h2>
        <p className="mt-2 text-sm leading-6 text-forest/60">
          Amounts are normalized to INR for comparison. Revenue is shown in
          crore; profit in lakh. Missing years remain gaps, not zeros.
        </p>
      </div>

      {summaries.length === 0 || (!hasRevenue && !hasProfit) ? (
        <div className="mt-6">
          <EmptyState
            title="No financial history available"
            description="The loaded records do not contain usable annual revenue or profit values."
            compact
          />
        </div>
      ) : (
        <div className="mt-7 grid gap-8 lg:grid-cols-2">
          <figure className="min-w-0">
            <figcaption>
              <h3 className="font-semibold text-forest">Revenue · ₹ crore</h3>
              <p className="mt-1 text-xs leading-5 text-forest/55">
                Source-reported amounts. The gold bar, when present, is a
                separate unverified unit assumption.
              </p>
            </figcaption>
            {hasRevenue ? (
              <div
                ref={revenueRef}
                data-bars-seen={revenueSeen}
                className="growing-bars mt-4 h-64 min-w-0 sm:h-72"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={revenueData}
                    margin={{ top: 8, right: 4, bottom: 4, left: 0 }}
                    accessibilityLayer
                    aria-label="Annual reported revenue in crore rupees"
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="#29254018"
                      strokeDasharray="3 5"
                    />
                    <XAxis
                      dataKey="year"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#2925407a", fontSize: 10 }}
                      tickMargin={10}
                      minTickGap={10}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#2925407a", fontSize: 11 }}
                      tickFormatter={(value: number) =>
                        new Intl.NumberFormat("en-IN", {
                          maximumFractionDigits: 1,
                        }).format(value)
                      }
                      width={48}
                    />
                    <Tooltip
                      formatter={(value, name) => [
                        typeof value === "number"
                          ? formatChartAmount(value, "crore")
                          : "Unavailable",
                        name === "Unverified assumption"
                          ? "Assumption · not source-reported"
                          : "As reported",
                      ]}
                      labelFormatter={(label) => `FY ${label}`}
                      contentStyle={{
                        border: "1px solid #29254020",
                        borderRadius: "8px",
                        color: "#292540",
                        fontSize: "12px",
                      }}
                    />
                    {hasAssumption && (
                      <Legend
                        formatter={(value) =>
                          value === "Unverified assumption"
                            ? "Assumption · not source-reported"
                            : "As reported"
                        }
                      />
                    )}
                    <Bar
                      className="bar-series"
                      dataKey="reported"
                      name="As reported"
                      fill="#7050a1"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                      isAnimationActive={false}
                    />
                    {hasAssumption && (
                      <Bar
                        className="bar-series bar-series-assumption"
                        dataKey="assumption"
                        name="Unverified assumption"
                        fill="#c080ce"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={40}
                        isAnimationActive={false}
                      />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="mt-4">
                <EmptyState
                  title="Revenue is unavailable"
                  description="No annual revenue values could be normalized."
                  compact
                />
              </div>
            )}
          </figure>

          <figure className="min-w-0 border-t border-forest/10 pt-6 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0">
            <figcaption>
              <h3 className="font-semibold text-forest">Net profit · ₹ lakh</h3>
              <p className="mt-1 text-xs leading-5 text-forest/55">
                Negative values are losses and remain below the zero line.
              </p>
            </figcaption>
            {hasProfit ? (
              <div
                ref={profitRef}
                data-bars-seen={profitSeen}
                className="growing-bars mt-4 h-64 min-w-0 sm:h-72"
              >
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={profitData}
                    margin={{ top: 8, right: 4, bottom: 4, left: 0 }}
                    accessibilityLayer
                    aria-label="Annual net profit or loss in lakh rupees"
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="#29254018"
                      strokeDasharray="3 5"
                    />
                    <XAxis
                      dataKey="year"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#2925407a", fontSize: 10 }}
                      tickMargin={10}
                      minTickGap={10}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: "#2925407a", fontSize: 11 }}
                      tickFormatter={(value: number) =>
                        new Intl.NumberFormat("en-IN", {
                          maximumFractionDigits: 1,
                        }).format(value)
                      }
                      width={48}
                    />
                    <ReferenceLine y={0} stroke="#29254055" />
                    <Tooltip
                      formatter={(value) => [
                        typeof value === "number"
                          ? formatChartAmount(value, "lakh")
                          : "Unavailable",
                        "Net profit / loss",
                      ]}
                      labelFormatter={(label) => `FY ${label}`}
                      contentStyle={{
                        border: "1px solid #29254020",
                        borderRadius: "8px",
                        color: "#292540",
                        fontSize: "12px",
                      }}
                    />
                    <Bar
                      className="bar-series"
                      dataKey="value"
                      name="Net profit / loss"
                      fill="#9b5bad"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={40}
                      isAnimationActive={false}
                    >
                      {profitData.map((point) => (
                        <Cell
                          key={point.year}
                          className={
                            point.value !== null && point.value < 0
                              ? "bar-loss"
                              : undefined
                          }
                          fill={
                            point.value !== null && point.value < 0
                              ? "#a05c4b"
                              : "#9b5bad"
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
                  title="Profit is unavailable"
                  description="No annual profit values could be normalized."
                  compact
                />
              </div>
            )}
          </figure>
        </div>
      )}
    </section>
  );
}
