import type {
  FinancialCalculationResult,
  FinancialComparisonSource,
  FinancialMetric,
  FinancialYearSummary,
  Filing,
  MetricUnavailableReason,
  NormalizedFinancialStatement,
  SourcedMetric,
} from "./types";

function sourceIds(...groups: readonly (readonly string[])[]): string[] {
  return [...new Set(groups.flat())];
}

function unavailable(
  sourceFilingIds: readonly string[],
  reason: MetricUnavailableReason,
): SourcedMetric {
  return { value: null, sourceFilingIds, unavailableReason: reason };
}

function metric(
  value: number | null,
  sourceFilingIds: readonly string[],
  missingReason: MetricUnavailableReason = "missing_value",
): SourcedMetric {
  return value === null
    ? unavailable(sourceFilingIds, missingReason)
    : { value, sourceFilingIds };
}

function calculatedMetric(
  value: number,
  sourceFilingIds: readonly string[],
): SourcedMetric {
  return { value, sourceFilingIds };
}

export function calculatePercentageChange(
  current: number,
  previous: number,
): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}

function findRevenueGrowth(
  current: SourcedMetric,
  previous: SourcedMetric | null,
): SourcedMetric {
  const sources = previous
    ? sourceIds(previous.sourceFilingIds, current.sourceFilingIds)
    : current.sourceFilingIds;
  if (!previous) return unavailable(sources, "missing_source");
  if (current.value === null) {
    return unavailable(sources, current.unavailableReason ?? "missing_value");
  }
  if (previous.value === null) {
    return unavailable(sources, previous.unavailableReason ?? "missing_value");
  }
  if (previous.value === 0) return unavailable(sources, "zero_baseline");

  const change = calculatePercentageChange(current.value, previous.value);
  return change === null
    ? unavailable(sources, "zero_baseline")
    : calculatedMetric(change, sources);
}

function findProfitChange(
  current: SourcedMetric,
  previous: SourcedMetric | null,
): SourcedMetric {
  const sources = previous
    ? sourceIds(previous.sourceFilingIds, current.sourceFilingIds)
    : current.sourceFilingIds;
  if (!previous) return unavailable(sources, "missing_source");
  if (current.value === null) {
    return unavailable(sources, current.unavailableReason ?? "missing_value");
  }
  if (previous.value === null) {
    return unavailable(sources, previous.unavailableReason ?? "missing_value");
  }
  if (previous.value <= 0) {
    return unavailable(sources, "non_positive_baseline");
  }

  const change = calculatePercentageChange(current.value, previous.value);
  return change === null
    ? unavailable(sources, "zero_baseline")
    : calculatedMetric(change, sources);
}

function findProfitMargin(
  revenue: SourcedMetric,
  netProfit: SourcedMetric,
): SourcedMetric {
  const sources = sourceIds(revenue.sourceFilingIds, netProfit.sourceFilingIds);
  if (revenue.value === null) {
    return unavailable(sources, revenue.unavailableReason ?? "missing_value");
  }
  if (netProfit.value === null) {
    return unavailable(sources, netProfit.unavailableReason ?? "missing_value");
  }
  if (revenue.value === 0) return unavailable(sources, "zero_baseline");

  return calculatedMetric((netProfit.value / revenue.value) * 100, sources);
}

function statementMetric(
  statement: NormalizedFinancialStatement | undefined,
  sourceFilingId: string | null,
  financialMetric: FinancialMetric,
): SourcedMetric {
  const sources = sourceFilingId ? [sourceFilingId] : [];
  if (!sourceFilingId) return unavailable(sources, "missing_source");
  if (!statement) return unavailable(sources, "missing_statement");
  return metric(statement.amounts[financialMetric], sources);
}

function validateSelection(
  selection: FinancialComparisonSource,
  filing: Filing | undefined,
  filings: readonly Filing[],
): Filing {
  if (!filing) {
    throw new Error(
      `No filing found for ${selection.sourceFilingId} (${selection.financialYear}).`,
    );
  }
  if (filing.form !== "AOC-4" || filing.financialYear !== selection.financialYear) {
    throw new Error(
      `Comparison source ${filing.id} is not an AOC-4 for ${selection.financialYear}.`,
    );
  }
  if (filing.filingNature === "event") {
    throw new Error(`Comparison source ${filing.id} is not a financial statement.`);
  }

  const sameFilingKey = filings.filter(
    (candidate) =>
      candidate.id !== filing.id &&
      candidate.form === filing.form &&
      candidate.filingNumber === filing.filingNumber &&
      candidate.financialYear === filing.financialYear,
  );
  if (
    filing.financials?.dataCompleteness === "partial" &&
    sameFilingKey.some(
      (candidate) => candidate.financials?.dataCompleteness === "complete",
    )
  ) {
    throw new Error(
      `Comparison source ${filing.id} is a partial duplicate with a complete filing available.`,
    );
  }

  const supersededIds = new Set(
    filings.flatMap((candidate) =>
      candidate.supersedesRecordId ? [candidate.supersedesRecordId] : [],
    ),
  );
  if (supersededIds.has(filing.id)) {
    throw new Error(`Comparison source ${filing.id} has been superseded.`);
  }
  const activeRevisions = filings.filter(
    (candidate) =>
      candidate.form === "AOC-4" &&
      candidate.financialYear === selection.financialYear &&
      candidate.filingNature === "revised" &&
      !supersededIds.has(candidate.id),
  );
  if (
    activeRevisions.length === 1 &&
    activeRevisions[0].id !== filing.id
  ) {
    throw new Error(
      `Comparison source for ${selection.financialYear} must use active revision ${activeRevisions[0].id}.`,
    );
  }

  return filing;
}

export function calculateFinancialYears(input: {
  financialYears: readonly string[];
  financialComparisonSources: readonly FinancialComparisonSource[];
  filings: readonly Filing[];
  normalizedStatements: readonly NormalizedFinancialStatement[];
}): FinancialCalculationResult {
  const selectionsByYear = new Map<string, FinancialComparisonSource>();
  for (const selection of input.financialComparisonSources) {
    if (selectionsByYear.has(selection.financialYear)) {
      throw new Error(
        `More than one comparison source is configured for ${selection.financialYear}.`,
      );
    }
    if (!input.financialYears.includes(selection.financialYear)) {
      throw new Error(
        `Comparison source ${selection.sourceFilingId} uses an unknown financial year.`,
      );
    }
    selectionsByYear.set(selection.financialYear, selection);
  }

  const filingsById = new Map(input.filings.map((filing) => [filing.id, filing]));
  const statementsById = new Map(
    input.normalizedStatements.map((statement) => [
      statement.sourceFilingId,
      statement,
    ]),
  );
  let previousRevenue: SourcedMetric | null = null;
  let previousProfit: SourcedMetric | null = null;
  const missingFinancialYears: string[] = [];

  const financialYearSummaries = input.financialYears.map((financialYear) => {
    const selection = selectionsByYear.get(financialYear);
    if (!selection) {
      missingFinancialYears.push(financialYear);
    }

    const selectedFiling = selection
      ? validateSelection(
          selection,
          filingsById.get(selection.sourceFilingId),
          input.filings,
        )
      : null;
    const selectedFilingId = selectedFiling?.id ?? null;
    const statement = selectedFilingId
      ? statementsById.get(selectedFilingId)
      : undefined;
    const revenue = statementMetric(statement, selectedFilingId, "revenueINR");
    const netProfit = statementMetric(statement, selectedFilingId, "netProfitINR");
    const summary: FinancialYearSummary = {
      financialYear,
      selectedFilingId,
      selectedFilingNature: selectedFiling?.filingNature ?? null,
      revenueINR: revenue,
      netProfitINR: netProfit,
      revenueGrowthPercent: findRevenueGrowth(revenue, previousRevenue),
      profitChangePercent: findProfitChange(netProfit, previousProfit),
      profitMarginPercent: findProfitMargin(revenue, netProfit),
      totalAssetsINR: statementMetric(
        statement,
        selectedFilingId,
        "totalAssetsINR",
      ),
      totalLiabilitiesINR: statementMetric(
        statement,
        selectedFilingId,
        "totalLiabilitiesINR",
      ),
    };

    previousRevenue = revenue;
    previousProfit = netProfit;
    return summary;
  });

  return {
    financialYearSummaries,
    missingFinancialYearFilingIds: input.filings
      .filter((filing) => !filing.financialYear)
      .map((filing) => filing.id),
    missingFinancialYears,
  };
}
