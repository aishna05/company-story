import {
  formatCompactCurrency,
  formatDisplayDate,
} from "../utils/formatters.ts";
import type {
  CompanyTimelineEvent,
  CompanyTimelineEventKind,
  Filing,
  FinancialYearSummary,
  TimelineSourceReference,
  ValidatedCompanyDataset,
} from "./types";

const eventKindOrder: Record<CompanyTimelineEventKind, number> = {
  incorporation: 0,
  "director-change": 1,
  commencement: 2,
  "share-capital": 3,
  "financial-performance": 4,
  "annual-filings": 5,
};

function isValidIsoDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.valueOf()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function filingReference(
  filing: Filing,
  label: string,
): TimelineSourceReference {
  return {
    type: "filing",
    recordId: filing.id,
    label,
    form: filing.form,
    filingNumber: filing.filingNumber,
    filingDate: filing.filingDate,
    filingNature: filing.filingNature,
  };
}

function uniqueAnnualFilings(
  filings: readonly Filing[],
  financialYear: string,
): Filing[] {
  const groups = new Map<string, Filing[]>();
  for (const filing of filings) {
    if (
      filing.financialYear !== financialYear ||
      (filing.form !== "AOC-4" && filing.form !== "MGT-7")
    ) {
      continue;
    }
    const key = `${filing.form}|${filing.filingNumber}`;
    groups.set(key, [...(groups.get(key) ?? []), filing]);
  }

  return [...groups.values()]
    .map((group) =>
      [...group].sort((left, right) => {
        const leftCompleteness =
          left.financials?.dataCompleteness === "complete" ? 0 : 1;
        const rightCompleteness =
          right.financials?.dataCompleteness === "complete" ? 0 : 1;
        return (
          leftCompleteness - rightCompleteness ||
          Number(!isValidIsoDate(left.filingDate)) -
            Number(!isValidIsoDate(right.filingDate)) ||
          left.id.localeCompare(right.id)
        );
      })[0],
    )
    .sort(
      (left, right) =>
        left.filingDate.localeCompare(right.filingDate) ||
        left.form.localeCompare(right.form) ||
        left.id.localeCompare(right.id),
    );
}

function describeAnnualFilings(
  records: readonly Filing[],
  financialYear: string,
  selectedStatement: Filing | undefined,
): string {
  const statements = records.filter((filing) => filing.form === "AOC-4");
  const annualReturns = records.filter((filing) => filing.form === "MGT-7");
  const clauses: string[] = [];

  if (
    statements.some((filing) => filing.filingNature === "original") &&
    statements.some((filing) => filing.filingNature === "revised")
  ) {
    clauses.push(
      selectedStatement?.filingNature === "revised"
        ? `The original and revised AOC-4 statements are retained; the revised statement is selected for the ${financialYear} financial comparison.`
        : "Both original and revised AOC-4 statements are retained in the filing history.",
    );
  } else if (statements.length > 0) {
    clauses.push("The AOC-4 financial statement is on record.");
  }

  if (annualReturns.length > 0) {
    clauses.push("The MGT-7 annual return is also on record.");
  }

  return clauses.join(" ");
}

function performanceEvent(
  summary: FinancialYearSummary,
  previousSummary: FinancialYearSummary | undefined,
  filing: Filing,
  currency: ValidatedCompanyDataset["datasetMetadata"]["currency"]["code"],
): CompanyTimelineEvent | null {
  const revenue = summary.revenueINR.value;
  const netProfit = summary.netProfitINR.value;
  if (revenue === null && netProfit === null) return null;

  const revenueGrowth = summary.revenueGrowthPercent.value;
  const previousProfit = previousSummary?.netProfitINR.value ?? null;
  const returnedToPositive =
    netProfit !== null &&
    netProfit > 0 &&
    previousProfit !== null &&
    previousProfit < 0;
  const reportedLoss = netProfit !== null && netProfit < 0;
  const currencyText = (value: number | null) =>
    formatCompactCurrency(value, currency);

  let title = "Annual financial results reported";
  if (reportedLoss) {
    title = "Net loss reported";
  } else if (returnedToPositive) {
    title = "Net profit returned to positive";
  } else if (revenueGrowth !== null && revenueGrowth > 0) {
    title = "Revenue increased";
  } else if (revenueGrowth !== null && revenueGrowth < 0) {
    title = "Revenue declined";
  } else if (!previousSummary) {
    title = "First annual results reported";
  }

  let revenueExplanation: string;
  if (revenue === null) {
    revenueExplanation = "revenue is not reported";
  } else if (revenueGrowth === null) {
    revenueExplanation = `revenue of ${currencyText(revenue)}`;
  } else {
    const previousYear =
      previousSummary?.financialYear ?? "the prior reported year";
    if (revenueGrowth === 0) {
      revenueExplanation = `revenue remained at ${currencyText(revenue)} compared with ${previousYear}`;
    } else {
      const percentage = new Intl.NumberFormat("en-IN", {
        maximumFractionDigits: 1,
      }).format(Math.abs(revenueGrowth));
      const direction = revenueGrowth > 0 ? "up" : "down";
      revenueExplanation = `revenue of ${currencyText(revenue)}, ${direction} ${percentage}% from ${previousYear}`;
    }
  }

  let profitExplanation: string;
  if (netProfit === null) {
    profitExplanation = "net profit is not reported";
  } else if (netProfit < 0) {
    profitExplanation = `a net loss of ${currencyText(Math.abs(netProfit))}`;
  } else {
    profitExplanation = `net profit of ${currencyText(netProfit)}`;
  }

  const recoveryExplanation = returnedToPositive
    ? ` Net profit returned to a positive amount after a reported loss in ${previousSummary?.financialYear}.`
    : "";
  const sourceReference = filingReference(
    filing,
    `AOC-4 · ${filing.filingNature}`,
  );

  return {
    id: `financial-performance-${summary.financialYear.replace(/[^a-zA-Z0-9]+/g, "-")}`,
    kind: "financial-performance",
    tone: reportedLoss ? "negative" : returnedToPositive ? "positive" : "neutral",
    date: isValidIsoDate(filing.filingDate) ? filing.filingDate : null,
    financialYear: summary.financialYear,
    title,
    explanation: `The selected ${filing.filingNature} AOC-4 for ${summary.financialYear} reports ${revenueExplanation} and ${profitExplanation}.${recoveryExplanation}`,
    sourceReferences: [sourceReference],
  };
}

function compareEvents(
  left: CompanyTimelineEvent,
  right: CompanyTimelineEvent,
  financialYears: readonly string[],
): number {
  if (left.date && right.date) {
    const dateOrder = left.date.localeCompare(right.date);
    if (dateOrder !== 0) return dateOrder;
  } else if (left.date || right.date) {
    return left.date ? -1 : 1;
  }

  const leftYear = left.financialYear
    ? financialYears.indexOf(left.financialYear)
    : -1;
  const rightYear = right.financialYear
    ? financialYears.indexOf(right.financialYear)
    : -1;
  if (leftYear !== rightYear) {
    if (leftYear < 0) return -1;
    if (rightYear < 0) return 1;
    return leftYear - rightYear;
  }
  return (
    eventKindOrder[left.kind] - eventKindOrder[right.kind] ||
    left.id.localeCompare(right.id)
  );
}

export function buildCompanyTimeline(
  dataset: ValidatedCompanyDataset,
  financialYearSummaries: readonly FinancialYearSummary[],
): CompanyTimelineEvent[] {
  const { company, filings, datasetMetadata } = dataset;
  const currency = datasetMetadata.currency.code;
  const filingsById = new Map(filings.map((filing) => [filing.id, filing]));
  const events: CompanyTimelineEvent[] = [];

  if (isValidIsoDate(company.incorporationDate)) {
    events.push({
      id: `incorporation-${company.id}`,
      kind: "incorporation",
      tone: "neutral",
      date: company.incorporationDate,
      financialYear: null,
      title: "Company incorporated",
      explanation: `The company profile records incorporation on ${formatDisplayDate(company.incorporationDate)}. No incorporation filing is included in this synthetic dataset.`,
      sourceReferences: [
        {
          type: "company-profile",
          recordId: company.id,
          label: "Company profile · incorporation date (no incorporation filing supplied)",
        },
      ],
    });
  }

  for (const filing of filings) {
    const commencementDate = filing.commencementDeclaration?.commencementDate;
    if (
      filing.form === "INC-20A" &&
      isValidIsoDate(commencementDate)
    ) {
      events.push({
        id: `commencement-${filing.id}`,
        kind: "commencement",
        tone: "neutral",
        date: commencementDate,
        financialYear: filing.financialYear ?? null,
        title: "Business commencement declared",
        explanation: `The INC-20A records the commencement of business on ${formatDisplayDate(commencementDate)}.`,
        sourceReferences: [filingReference(filing, "INC-20A · commencement")],
      });
    }

    const directorChange = filing.directorChange;
    if (
      filing.form === "DIR-12" &&
      directorChange &&
      directorChange.action !== "particulars-updated" &&
      isValidIsoDate(directorChange.effectiveDate)
    ) {
      const actionLabel =
        directorChange.action === "appointed" ? "appointed" : "resigned";
      events.push({
        id: `director-change-${filing.id}`,
        kind: "director-change",
        tone: "neutral",
        date: directorChange.effectiveDate,
        financialYear: filing.financialYear ?? null,
        title: `Director ${actionLabel} · ${directorChange.directorName}`,
        explanation: `The DIR-12 records that ${directorChange.directorName} was ${actionLabel} effective ${formatDisplayDate(directorChange.effectiveDate)}.`,
        sourceReferences: [filingReference(filing, `DIR-12 · ${actionLabel}`)],
      });
    }

    const capitalChange = filing.shareCapitalChange;
    if (
      filing.form === "PAS-3" &&
      capitalChange &&
      isValidIsoDate(capitalChange.allotmentDate)
    ) {
      const shareCount = new Intl.NumberFormat("en-IN").format(
        capitalChange.allottedShares,
      );
      events.push({
        id: `share-capital-${filing.id}`,
        kind: "share-capital",
        tone: "neutral",
        date: capitalChange.allotmentDate,
        financialYear: filing.financialYear ?? null,
        title: "Paid-up share capital increased",
        explanation: `The PAS-3 records an allotment of ${shareCount} ${capitalChange.shareClass.toLowerCase()} for ${formatCompactCurrency(capitalChange.allotmentAmountINR, currency)}. Paid-up capital moved from ${formatCompactCurrency(capitalChange.previousPaidUpCapitalINR, currency)} to ${formatCompactCurrency(capitalChange.newPaidUpCapitalINR, currency)}.`,
        sourceReferences: [filingReference(filing, "PAS-3 · share allotment")],
      });
    }
  }

  for (let index = 0; index < financialYearSummaries.length; index += 1) {
    const summary = financialYearSummaries[index];
    const selectedFiling = summary.selectedFilingId
      ? filingsById.get(summary.selectedFilingId)
      : undefined;
    if (!selectedFiling || selectedFiling.form !== "AOC-4") continue;
    const event = performanceEvent(
      summary,
      financialYearSummaries[index - 1],
      selectedFiling,
      currency,
    );
    if (event) events.push(event);
  }

  for (const financialYear of datasetMetadata.financialYears) {
    const records = uniqueAnnualFilings(filings, financialYear);
    if (records.length === 0) continue;

    const selectedSourceId = datasetMetadata.financialComparisonSources.find(
      (source) => source.financialYear === financialYear,
    )?.sourceFilingId;
    const selectedStatement = selectedSourceId
      ? filingsById.get(selectedSourceId)
      : undefined;
    const validFilingDates = records
      .map((filing) => filing.filingDate)
      .filter(isValidIsoDate)
      .sort();
    const filingDate = validFilingDates[validFilingDates.length - 1] ?? null;

    events.push({
      id: `annual-filings-${financialYear.replace(/[^a-zA-Z0-9]+/g, "-")}`,
      kind: "annual-filings",
      tone: "neutral",
      date: filingDate,
      financialYear,
      title: "Annual filings on record",
      explanation: describeAnnualFilings(
        records,
        financialYear,
        selectedStatement,
      ),
      sourceReferences: records.map((filing) =>
        filingReference(
          filing,
          filing.form === "AOC-4"
            ? `AOC-4 · ${filing.filingNature}`
            : "MGT-7 · annual return",
        ),
      ),
    });
  }

  return events.sort((left, right) =>
    compareEvents(left, right, datasetMetadata.financialYears),
  );
}
