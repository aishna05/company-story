import { calculatePercentageChange } from "./calculations.ts";
import type {
  DataQualityCategory,
  DataQualityIssue,
  DataQualityIssueType,
  Filing,
  IssueSeverity,
  ValidatedCompanyDataset,
} from "./types";

export const UNUSUAL_REVENUE_GROWTH_THRESHOLD_PERCENT = 100;

const financialMetricKeys = [
  "revenueINR",
  "otherIncomeINR",
  "totalIncomeINR",
  "operatingExpensesINR",
  "financeCostsINR",
  "depreciationAndAmortisationINR",
  "incomeTaxExpenseINR",
  "totalExpensesINR",
  "profitBeforeTaxINR",
  "netProfitINR",
  "cashAndCashEquivalentsINR",
  "tradeReceivablesINR",
  "propertyPlantAndEquipmentINR",
  "otherAssetsINR",
  "totalAssetsINR",
  "borrowingsINR",
  "tradePayablesINR",
  "otherLiabilitiesINR",
  "totalLiabilitiesINR",
  "shareCapitalINR",
  "reservesAndSurplusINR",
  "totalEquityINR",
  "totalLiabilitiesAndEquityINR",
] as const;

const requiredFieldsByForm: Partial<
  Record<Filing["form"], readonly string[]>
> = {
  "AOC-4": [
    "financials",
    "financials.revenueINR",
    "financials.netProfitINR",
    "financials.totalAssetsINR",
    "financials.totalLiabilitiesINR",
  ],
  "DIR-12": [
    "directorChange",
    "directorChange.action",
    "directorChange.directorName",
    "directorChange.effectiveDate",
  ],
  "PAS-3": [
    "shareCapitalChange",
    "shareCapitalChange.previousPaidUpCapitalINR",
    "shareCapitalChange.allotmentAmountINR",
    "shareCapitalChange.newPaidUpCapitalINR",
    "shareCapitalChange.allottedShares",
    "shareCapitalChange.faceValuePerShareINR",
    "shareCapitalChange.allotmentDate",
  ],
  "ADT-1": [
    "auditorAppointment",
    "auditorAppointment.auditorName",
    "auditorAppointment.appointmentDate",
  ],
  "INC-20A": [
    "commencementDeclaration",
    "commencementDeclaration.commencementDate",
  ],
};

const requiredCommonFields = [
  "id",
  "form",
  "filingNumber",
  "filingDate",
  "filingNature",
  "summary",
] as const;

const dateFieldPaths = [
  "filingDate",
  "directorChange.effectiveDate",
  "shareCapitalChange.allotmentDate",
  "auditorAppointment.appointmentDate",
  "auditorAppointment.termEndsOn",
  "commencementDeclaration.commencementDate",
  "commencementDeclaration.boardResolutionDate",
] as const;

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function valueAtPath(root: unknown, path: string): unknown {
  let value = root;
  for (const segment of path.split(".")) {
    if (!isRecord(value)) return undefined;
    value = value[segment];
  }
  return value;
}

function isMissing(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    (typeof value === "string" && value.trim().length === 0)
  );
}

function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.valueOf()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function uniqueIds(ids: readonly string[]): string[] {
  return [...new Set(ids)].sort();
}

function makeIssue(input: {
  issueId: string;
  type: DataQualityIssueType;
  severity: IssueSeverity;
  category: DataQualityCategory;
  filing: Filing;
  description: string;
  evidence: Readonly<Record<string, unknown>>;
  treatment: string;
  requiresHumanReview: boolean;
  sourceFilingIds?: readonly string[];
}): DataQualityIssue {
  return {
    issueId: input.issueId,
    type: input.type,
    severity: input.severity,
    category: input.category,
    affectedFilingId: input.filing.id,
    financialYear: input.filing.financialYear ?? null,
    description: input.description,
    evidence: input.evidence,
    treatment: input.treatment,
    requiresHumanReview: input.requiresHumanReview,
    sourceFilingIds: uniqueIds(
      input.sourceFilingIds ?? [input.filing.id],
    ),
    origin: "detector",
  };
}

function requiredPathsForFiling(filing: Filing): readonly string[] {
  const formFields = requiredFieldsByForm[filing.form] ?? [];
  const availableFields = formFields.filter((path) => {
    const parentPath = path.split(".").slice(0, -1).join(".");
    return !parentPath || !isMissing(valueAtPath(filing, parentPath));
  });
  return [
    ...requiredCommonFields,
    ...availableFields,
    ...(filing.filingNature === "revised" ? ["supersedesRecordId"] : []),
  ];
}

function detectMissingFields(filing: Filing): DataQualityIssue[] {
  const issues: DataQualityIssue[] = [];
  if (isMissing(filing.financialYear)) {
    issues.push(
      makeIssue({
        issueId: `missing-financial-year:${filing.id}`,
        type: "missing_financial_year",
        severity: "error",
        category: "confirmed-data-quality-problem",
        filing,
        description: "The filing record does not provide a financial year.",
        evidence: { field: "financialYear", observedValue: null },
        treatment:
          "Keep the financial year unknown; do not infer it from the filing date.",
        requiresHumanReview: true,
      }),
    );
  }

  for (const field of requiredPathsForFiling(filing)) {
    const value = valueAtPath(filing, field);
    if (!isMissing(value)) continue;

    const missingRevenue = field === "financials.revenueINR";
    issues.push(
      makeIssue({
        issueId: `missing-field:${filing.id}:${field}`,
        type: missingRevenue ? "missing_financial_value" : "missing_required_field",
        severity: "error",
        category: "confirmed-data-quality-problem",
        filing,
        description: `Required field ${field} is unavailable in this filing record.`,
        evidence: { field, observedValue: value ?? null },
        treatment: missingRevenue
          ? "Preserve the value as unavailable; never substitute zero. Use another explicitly selected complete filing only when the source mapping supports it."
          : "Flag the missing field and request source confirmation; do not infer a replacement.",
        requiresHumanReview: true,
      }),
    );
  }
  return issues;
}

function duplicateFilingGroups(filings: readonly Filing[]): Filing[][] {
  const groups = new Map<string, Filing[]>();
  for (const filing of filings) {
    const yearKey = filing.financialYear ?? "unknown-year";
    const key = `${filing.form}|${filing.filingNumber}|${yearKey}`;
    groups.set(key, [...(groups.get(key) ?? []), filing]);
  }
  return [...groups.values()].filter((group) => group.length > 1);
}

function duplicatePrimaryRank(filing: Filing): number {
  return filing.financials?.dataCompleteness === "complete" ? 0 : 1;
}

function detectDuplicateFilings(filings: readonly Filing[]): {
  issues: DataQualityIssue[];
  duplicateIds: ReadonlySet<string>;
} {
  const issues: DataQualityIssue[] = [];
  const duplicateIds = new Set<string>();

  for (const group of duplicateFilingGroups(filings)) {
    const sorted = [...group].sort(
      (left, right) =>
        duplicatePrimaryRank(left) - duplicatePrimaryRank(right) ||
        left.id.localeCompare(right.id),
    );
    const primary = sorted[0];
    for (const duplicate of sorted.slice(1)) {
      duplicateIds.add(duplicate.id);
      issues.push(
        makeIssue({
          issueId: `duplicate-filing:${duplicate.id}`,
          type: "duplicate_filing",
          severity: "error",
          category: "confirmed-data-quality-problem",
          filing: duplicate,
          description: `This record repeats the ${duplicate.form} filing identifier already present on ${primary.id}.`,
          evidence: {
            form: duplicate.form,
            filingNumber: duplicate.filingNumber,
            financialYear: duplicate.financialYear ?? null,
            primaryFilingId: primary.id,
            duplicateFilingIds: sorted.map((record) => record.id),
          },
          treatment:
            "Retain every source record. Do not count this repeated filing as another annual statement; use the explicit comparison-source selection.",
          requiresHumanReview: true,
          sourceFilingIds: sorted.map((record) => record.id),
        }),
      );
    }
  }
  return { issues, duplicateIds };
}

function detectInvalidDates(filing: Filing): DataQualityIssue[] {
  const issues: DataQualityIssue[] = [];
  for (const field of dateFieldPaths) {
    const value = valueAtPath(filing, field);
    if (value === undefined || value === null || isValidIsoDate(value)) continue;
    issues.push(
      makeIssue({
        issueId: `invalid-date:${filing.id}:${field}`,
        type: "invalid_filing_date",
        severity: "error",
        category: "confirmed-data-quality-problem",
        filing,
        description: `Date field ${field} is not a valid ISO calendar date.`,
        evidence: { field, suppliedValue: value },
        treatment:
          "Preserve and flag the supplied value. Do not normalize it or guess a replacement date.",
        requiresHumanReview: true,
      }),
    );
  }
  return issues;
}

function detectCompanyMetadataConflicts(
  dataset: ValidatedCompanyDataset,
): DataQualityIssue[] {
  const canonicalFields = {
    companyName: dataset.company.name,
    registeredOffice: dataset.company.registeredOffice,
    companyType: dataset.company.companyType,
  };
  const issues: DataQualityIssue[] = [];

  for (const filing of dataset.filings) {
    const reported = filing.companyInformationAsFiled;
    if (!reported) continue;

    const conflicts = Object.entries(canonicalFields).flatMap(([field, value]) => {
      const reportedValue = reported[field as keyof typeof reported];
      return reportedValue !== undefined && reportedValue !== value
        ? [{ field, canonicalValue: value, reportedValue }]
        : [];
    });
    if (conflicts.length === 0) continue;

    const relatedFilingIds = dataset.filings
      .filter(
        (candidate) =>
          candidate.id !== filing.id &&
          candidate.financialYear === filing.financialYear &&
          candidate.companyInformationAsFiled !== undefined,
      )
      .map((candidate) => candidate.id)
      .sort();
    issues.push(
      makeIssue({
        issueId: `company-metadata-conflict:${filing.id}`,
        type: "conflicting_company_information",
        severity: "review",
        category: "confirmed-data-quality-problem",
        filing,
        description:
          "Company information reported in this filing differs from the canonical company profile.",
        evidence: { conflicts, relatedFilingIds },
        treatment:
          "Keep the canonical profile and as-filed values separate; require human confirmation before correcting either value.",
        requiresHumanReview: true,
        sourceFilingIds: [filing.id, ...relatedFilingIds],
      }),
    );
  }
  return issues;
}

function detectRevisedFilingConflicts(
  filings: readonly Filing[],
): DataQualityIssue[] {
  const filingsById = new Map(filings.map((filing) => [filing.id, filing]));
  const issues: DataQualityIssue[] = [];

  for (const revised of filings) {
    if (revised.filingNature !== "revised" || !revised.supersedesRecordId) {
      continue;
    }
    const original = filingsById.get(revised.supersedesRecordId);
    if (!original) continue;

    const changedMetrics = financialMetricKeys.filter(
      (metric) =>
        original.financials?.[metric] !== revised.financials?.[metric],
    );
    if (changedMetrics.length === 0) continue;

    const originalValues = Object.fromEntries(
      changedMetrics.map((metric) => [
        metric,
        original.financials?.[metric] ?? null,
      ]),
    );
    const revisedValues = Object.fromEntries(
      changedMetrics.map((metric) => [
        metric,
        revised.financials?.[metric] ?? null,
      ]),
    );
    issues.push(
      makeIssue({
        issueId: `revised-filing-conflict:${revised.id}`,
        type: "revised_filing",
        severity: "review",
        category: "unusual-financial-pattern",
        filing: revised,
        description: `The revised statement differs from its original in ${changedMetrics.length} financial field(s). A revision can be valid; the difference requires version-aware handling.`,
        evidence: {
          originalFilingId: original.id,
          revisedFilingId: revised.id,
          changedMetrics,
          originalValues,
          revisedValues,
        },
        treatment:
          "Preserve both statements and use the explicitly selected active revision for annual comparison.",
        requiresHumanReview: true,
        sourceFilingIds: [original.id, revised.id],
      }),
    );
  }
  return issues;
}

function detectUnusualRevenueChanges(
  dataset: ValidatedCompanyDataset,
  duplicateIds: ReadonlySet<string>,
): DataQualityIssue[] {
  const selectionsByYear = new Map(
    dataset.datasetMetadata.financialComparisonSources.map((selection) => [
      selection.financialYear,
      selection,
    ]),
  );
  const filingsById = new Map(dataset.filings.map((filing) => [filing.id, filing]));
  const issues: DataQualityIssue[] = [];
  const years = dataset.datasetMetadata.financialYears;

  for (let index = 1; index < years.length; index += 1) {
    const previousYear = years[index - 1];
    const currentYear = years[index];
    const previousSelection = selectionsByYear.get(previousYear);
    if (!previousSelection) continue;
    const previousFiling = filingsById.get(previousSelection.sourceFilingId);
    const previousRevenue = previousFiling?.financials?.revenueINR;
    if (!previousFiling) continue;
    if (previousRevenue === undefined || previousRevenue === null) continue;
    if (previousRevenue <= 0) continue;

    const currentSelection = selectionsByYear.get(currentYear);
    const currentFilings = dataset.filings.filter(
      (filing) =>
        filing.form === "AOC-4" &&
        filing.financialYear === currentYear &&
        !duplicateIds.has(filing.id),
    );
    for (const filing of currentFilings) {
      const revenue = filing.financials?.revenueINR;
      if (revenue === undefined || revenue === null) continue;
      const growthPercent = calculatePercentageChange(revenue, previousRevenue);
      if (
        growthPercent === null ||
        growthPercent <= UNUSUAL_REVENUE_GROWTH_THRESHOLD_PERCENT
      ) {
        continue;
      }

      issues.push(
        makeIssue({
          issueId: `unusual-revenue-increase:${filing.id}`,
          type: "unusually_large_revenue_increase",
          severity: "review",
          category: "unusual-financial-pattern",
          filing,
          description: `Reported revenue increased by ${growthPercent.toFixed(1)}% from the prior selected financial year; this is a review signal, not an explanation of cause.`,
          evidence: {
            previousFinancialYear: previousYear,
            previousRevenueINR: previousRevenue,
            previousSourceFilingId: previousFiling.id,
            currentRevenueINR: revenue,
            configuredCurrentSourceFilingId:
              currentSelection?.sourceFilingId ?? null,
            changePercent: growthPercent,
            reviewThresholdPercent:
              UNUSUAL_REVENUE_GROWTH_THRESHOLD_PERCENT,
          },
          treatment:
            "Retain the reported value and flag it for context. If a revision supersedes this filing, use the configured active revision for the annual comparison.",
          requiresHumanReview: true,
          sourceFilingIds: [
            previousFiling.id,
            filing.id,
            ...(currentSelection ? [currentSelection.sourceFilingId] : []),
          ],
        }),
      );
    }
  }
  return issues;
}

function detectUnusualSelectedFinancialValues(
  dataset: ValidatedCompanyDataset,
): DataQualityIssue[] {
  const filingsById = new Map(dataset.filings.map((filing) => [filing.id, filing]));
  const issues: DataQualityIssue[] = [];
  for (const selection of dataset.datasetMetadata.financialComparisonSources) {
    const filing = filingsById.get(selection.sourceFilingId);
    const netProfit = filing?.financials?.netProfitINR;
    if (!filing || netProfit === undefined || netProfit === null || netProfit >= 0) {
      continue;
    }
    issues.push(
      makeIssue({
        issueId: `negative-net-profit:${filing.id}`,
        type: "negative_net_profit",
        severity: "review",
        category: "unusual-financial-pattern",
        filing,
        description: `The selected statement reports a net loss of ${netProfit} INR. A loss can be a valid financial result.`,
        evidence: {
          metric: "netProfitINR",
          valueINR: netProfit,
          selectedFilingNature: filing.filingNature,
        },
        treatment:
          "Preserve the negative sign and present it as a loss; do not treat it as zero or as a confirmed data error.",
        requiresHumanReview: true,
      }),
    );
  }
  return issues;
}

function detectDirectorEvents(filings: readonly Filing[]): DataQualityIssue[] {
  const issues: DataQualityIssue[] = [];
  for (const filing of filings) {
    const change = filing.directorChange;
    if (!change || change.action === "particulars-updated") continue;
    const relatedIds = filings
      .filter(
        (candidate) =>
          candidate.id !== filing.id &&
          candidate.directorChange !== undefined &&
          (candidate.relatedRecordIds?.includes(filing.id) === true ||
            filing.relatedRecordIds?.includes(candidate.id) === true),
      )
      .map((candidate) => candidate.id)
      .sort();
    const action = change.action === "resigned" ? "resignation" : "appointment";
    issues.push(
      makeIssue({
        issueId: `director-event:${filing.id}`,
        type: "director_change_business_event",
        severity: "info",
        category: "informational-business-event",
        filing,
        description: `A director ${action} for ${change.directorName} is recorded.`,
        evidence: {
          directorName: change.directorName,
          action: change.action,
          effectiveDate: change.effectiveDate,
          relatedFilingIds: relatedIds,
        },
        treatment:
          "Present as a dated corporate event. Do not label it a data error or infer a reason.",
        requiresHumanReview: false,
        sourceFilingIds: [filing.id, ...relatedIds],
      }),
    );
  }
  return issues;
}

function detectShareCapitalEvents(
  filings: readonly Filing[],
): DataQualityIssue[] {
  const issues: DataQualityIssue[] = [];
  for (const filing of filings) {
    const change = filing.shareCapitalChange;
    if (filing.form !== "PAS-3" || !change) continue;
    const precedingAllotments = filings
      .filter(
        (candidate) =>
          candidate.id !== filing.id &&
          candidate.form === "PAS-3" &&
          candidate.shareCapitalChange?.newPaidUpCapitalINR ===
            change.previousPaidUpCapitalINR,
      )
      .map((candidate) => candidate.id)
      .sort();
    const relatedIds = uniqueIds([
      ...precedingAllotments,
      ...(filing.relatedRecordIds ?? []),
    ]);
    issues.push(
      makeIssue({
        issueId: `share-capital-event:${filing.id}`,
        type: "share_capital_change_business_event",
        severity: "info",
        category: "informational-business-event",
        filing,
        description: `A PAS-3 reports an allotment of ${change.allotmentAmountINR} INR, changing paid-up capital to ${change.newPaidUpCapitalINR} INR.`,
        evidence: {
          previousPaidUpCapitalINR: change.previousPaidUpCapitalINR,
          allotmentAmountINR: change.allotmentAmountINR,
          newPaidUpCapitalINR: change.newPaidUpCapitalINR,
          allottedShares: change.allottedShares,
          relatedFilingIds: relatedIds,
        },
        treatment:
          "Present as a share-capital event and link the supporting filings; do not classify a supported capital increase as a data-quality error.",
        requiresHumanReview: false,
        sourceFilingIds: [filing.id, ...relatedIds],
      }),
    );
  }
  return issues;
}

export function detectDataQualityIssues(
  dataset: ValidatedCompanyDataset,
): DataQualityIssue[] {
  const duplicateResult = detectDuplicateFilings(dataset.filings);
  const issues = [
    ...dataset.filings.flatMap(detectMissingFields),
    ...duplicateResult.issues,
    ...dataset.filings.flatMap(detectInvalidDates),
    ...detectCompanyMetadataConflicts(dataset),
    ...detectRevisedFilingConflicts(dataset.filings),
    ...detectUnusualRevenueChanges(dataset, duplicateResult.duplicateIds),
    ...detectUnusualSelectedFinancialValues(dataset),
    ...detectDirectorEvents(dataset.filings),
    ...detectShareCapitalEvents(dataset.filings),
  ];
  const ids = new Set<string>();
  for (const issue of issues) {
    if (ids.has(issue.issueId)) {
      throw new Error(`Anomaly rule generated duplicate issue ID ${issue.issueId}.`);
    }
    ids.add(issue.issueId);
  }
  return issues.sort((left, right) => left.issueId.localeCompare(right.issueId));
}
