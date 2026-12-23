import { filingRecordSchema } from "../data/filingsSchema.ts";
import type {
  CompanyStoryEvent,
  DataQualityIssue,
  FilingRecord,
  FilingsAnalysis,
  FinancialYearSummary,
  IssueCategory,
  IssueSeverity,
  RawFilingsDataset,
} from "./filingsTypes";

const unitMultipliers: Readonly<Record<string, number>> = {
  rupees: 1,
  lakhs: 100_000,
  crores: 10_000_000,
};

const unusualRevenueIncreasePercent = 100;
const unusualRevenueDeclinePercent = -50;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function numberValue(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function isValidIsoDate(value: string | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.valueOf()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function parseDayFirstDate(value: string | null): string | null {
  if (!value) return null;
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return null;
  const normalized = `${match[3]}-${match[2]}-${match[1]}`;
  return isValidIsoDate(normalized) ? normalized : null;
}

function parseFinancialYear(value: string | null): number | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  if (!match) return null;
  const start = Number(match[1]);
  const expectedEnd = String((start + 1) % 100).padStart(2, "0");
  return match[2] === expectedEnd ? start : null;
}

function formatFinancialYear(start: number): string {
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

function parseRows(raw: RawFilingsDataset): FilingRecord[] {
  return raw.filings.map((source, sourceIndex) => {
    const parsed = filingRecordSchema.safeParse(source);
    const record = isRecord(source) ? source : {};
    const id = stringValue(record["id"]);
    const recordErrors = parsed.success
      ? []
      : parsed.error.issues.map((issue) => {
          const field = issue.path.length > 0 ? issue.path.join(".") : "record";
          return `${field}: ${issue.message}`;
        });

    if (!isRecord(source)) recordErrors.push("record: expected a JSON object");
    if (isRecord(source) && !id) recordErrors.push("id: missing or blank");
    if (isRecord(source) && !stringValue(record["form"])) {
      recordErrors.push("form: missing or blank");
    }
    if (isRecord(source) && !stringValue(record["filed"])) {
      recordErrors.push("filed: missing or blank");
    }

    return {
      sourceIndex,
      sourceKey: `row-${sourceIndex + 1}-${id ?? "no-id"}`,
      raw: source,
      id,
      form: stringValue(record["form"]),
      filed: stringValue(record["filed"]),
      normalizedFiled: stringValue(record["filed"]),
      financialYear: stringValue(record["financial_year"]),
      unit: stringValue(record["unit"]),
      revenue: numberValue(record["revenue"]),
      profit: numberValue(record["profit"]),
      recordErrors: [...new Set(recordErrors)],
    };
  });
}

function normalizeDuplicateDates(rows: readonly FilingRecord[]): FilingRecord[] {
  const isoPeers = new Set<string>();
  for (const row of rows) {
    if (!row.id || !isValidIsoDate(row.filed)) continue;
    isoPeers.add(`${row.id}\u0000${row.filed}\u0000${stableValue(row.raw)}`);
  }

  return rows.map((row) => {
    if (isValidIsoDate(row.filed) || !row.id) return row;
    const parsedDate = parseDayFirstDate(row.filed);
    if (!parsedDate) return { ...row, normalizedFiled: null };
    const hasMatchingPeer = isoPeers.has(
      `${row.id}\u0000${parsedDate}\u0000${stableValue(row.raw)}`,
    );
    return {
      ...row,
      normalizedFiled: hasMatchingPeer ? parsedDate : null,
    };
  });
}

function classifyIssue(
  category: IssueCategory,
  severity: IssueSeverity,
): DataQualityIssue["classification"] {
  if (category === "financial-review") return "unusual-financial-pattern";
  if (
    category === "company-event" ||
    category === "coverage-gap" ||
    severity === "info"
  ) {
    return "informational-notice";
  }
  return "confirmed-data-quality-problem";
}

function createIssue(input: {
  id: string;
  severity: IssueSeverity;
  category: IssueCategory;
  title: string;
  description: string;
  treatment: string;
  rows: readonly FilingRecord[];
  evidence?: Readonly<Record<string, unknown>>;
  classification?: DataQualityIssue["classification"];
  financialYear?: string | null;
  requiresHumanReview?: boolean;
}): DataQualityIssue {
  return {
    id: input.id,
    severity: input.severity,
    category: input.category,
    classification:
      input.classification ?? classifyIssue(input.category, input.severity),
    title: input.title,
    description: input.description,
    treatment: input.treatment,
    financialYear:
      "financialYear" in input
        ? input.financialYear ?? null
        : input.rows.find((row) => row.financialYear !== null)?.financialYear ??
          null,
    requiresHumanReview:
      input.requiresHumanReview ?? input.severity !== "info",
    affectedRowIndexes: input.rows.map((row) => row.sourceIndex),
    sourceFilingIds: [
      ...new Set(
        input.rows.flatMap((row) => (row.id ? [row.id] : [])),
      ),
    ],
    evidence: input.evidence ?? {},
  };
}

function stableValue(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableValue).join(",")}]`;
  }
  if (!isRecord(value)) return JSON.stringify(value) ?? "undefined";
  return `{${Object.keys(value)
    .filter((key) => key !== "filed")
    .sort()
    .map((key) => `${JSON.stringify(key)}:${stableValue(value[key])}`)
    .join(",")}}`;
}

function detectRecordIssues(rows: readonly FilingRecord[]): DataQualityIssue[] {
  const issues: DataQualityIssue[] = [];
  for (const row of rows) {
    if (row.recordErrors.length > 0) {
      issues.push(
        createIssue({
          id: `invalid-record-${row.sourceIndex}`,
          severity: "error",
          category: "record-quality",
          title: `Filing row ${row.sourceIndex + 1} has invalid required fields`,
          description: row.recordErrors.join("; "),
          treatment:
            "Keep the original row visible and exclude only its unusable fields from calculations until the source is verified.",
          rows: [row],
          evidence: { recordErrors: row.recordErrors },
        }),
      );
    }

    if (row.form?.toLowerCase() === "accounts") {
      if (!row.financialYear) {
        issues.push(
          createIssue({
            id: `missing-year-${row.sourceIndex}`,
            severity: "error",
            category: "record-quality",
            title: "Accounts filing has no financial year",
            description:
              "The accounts record does not identify a financial year.",
            treatment:
              "Preserve the year as unknown and do not infer it from the filing date.",
            rows: [row],
            evidence: { financial_year: null },
          }),
        );
      } else if (parseFinancialYear(row.financialYear) === null) {
        issues.push(
          createIssue({
            id: `invalid-year-${row.sourceIndex}`,
            severity: "error",
            category: "record-quality",
            title: "Accounts filing has an invalid financial-year label",
            description: `The supplied period ${row.financialYear} is not a valid consecutive financial year.`,
            treatment:
              "Preserve the supplied label and request confirmation; do not normalize it automatically.",
            rows: [row],
            evidence: { financial_year: row.financialYear },
          }),
        );
      }

      const missingMetrics = [
        ...(row.revenue === null ? ["revenue"] : []),
        ...(row.profit === null ? ["profit"] : []),
      ];
      if (missingMetrics.length > 0) {
        issues.push(
          createIssue({
            id: `missing-financial-values-${row.sourceIndex}`,
            severity: "error",
            category: "record-quality",
            title: "Accounts filing is missing financial values",
            description: `The source does not provide ${missingMetrics.join(" and ")}.`,
            treatment:
              "Keep missing values unavailable; never substitute zero.",
            rows: [row],
            evidence: { missingMetrics },
          }),
        );
      }

      if (row.unit === null || !(row.unit in unitMultipliers)) {
        issues.push(
          createIssue({
            id: `unknown-unit-${row.sourceIndex}`,
            severity: "error",
            category: "record-quality",
            title: "Accounts filing has no supported financial unit",
            description: `The supplied unit ${row.unit ?? "is missing"} cannot be safely normalized.`,
            treatment:
              "Preserve source values and exclude them from normalized comparisons until the unit is confirmed.",
            rows: [row],
            evidence: { unit: row.unit },
          }),
        );
      }
    }

    if (row.filed !== null && !isValidIsoDate(row.filed)) {
      if (row.normalizedFiled !== null) {
        issues.push(
          createIssue({
            id: `normalized-duplicate-date-${row.sourceIndex}`,
            severity: "info",
            category: "record-quality",
            classification: "informational-notice",
            title: "Duplicate filing date normalized for display",
            description:
              "This duplicate uses a day-first date string that matches the ISO date on its identical peer.",
            treatment:
              "Use the matching ISO date for sorting and display. Keep the original date string unchanged in the source record.",
            rows: [row],
            evidence: {
              originalFiled: row.filed,
              normalizedFiled: row.normalizedFiled,
              matchingFilingId: row.id,
            },
            requiresHumanReview: false,
          }),
        );
      } else {
        issues.push(
          createIssue({
            id: `invalid-date-${row.sourceIndex}`,
            severity: "error",
            category: "record-quality",
            title: "Filing date is not a valid ISO calendar date",
            description: `The source supplies “${row.filed}” as the filed date.`,
            treatment:
              "Keep the original date string, flag it, and do not guess a replacement.",
            rows: [row],
            evidence: { filed: row.filed },
          }),
        );
      }
    }
  }

  const rowsById = new Map<string, FilingRecord[]>();
  for (const row of rows) {
    if (!row.id) continue;
    rowsById.set(row.id, [...(rowsById.get(row.id) ?? []), row]);
  }
  for (const [id, matchingRows] of rowsById) {
    if (matchingRows.length < 2) continue;
    const contentMatches = new Set(
      matchingRows.map((row) => stableValue(row.raw)),
    ).size === 1;
    issues.push(
      createIssue({
        id: `duplicate-id-${id}`,
        severity: "error",
        category: "record-quality",
        title: `Filing identifier ${id} is repeated`,
        description: contentMatches
          ? "The rows have the same filing content apart from the supplied filed-date representation."
          : "Multiple source rows share this filing identifier and may contain different values.",
        treatment:
          "Retain every source row and distinguish occurrences in the interface without changing the source identifier.",
        rows: matchingRows,
        evidence: {
          occurrenceCount: matchingRows.length,
          sourceRows: matchingRows.map((row) => row.sourceIndex + 1),
          contentMatchesExceptFiledDate: contentMatches,
        },
      }),
    );
  }

  return issues;
}

function normalizedAmount(row: FilingRecord, field: "revenue" | "profit"): number | null {
  const value = row[field];
  if (value === null || row.unit === null || !(row.unit in unitMultipliers)) {
    return null;
  }
  return Math.round(value * unitMultipliers[row.unit]);
}

function rowIsRevision(row: FilingRecord): boolean {
  const note = isRecord(row.raw) ? stringValue(row.raw["note"]) : null;
  return note?.toLowerCase().includes("revised") ?? false;
}

function sameFinancialContent(rows: readonly FilingRecord[]): boolean {
  const signatures = new Set(
    rows.map((row) =>
      JSON.stringify([
        row.form,
        row.financialYear,
        row.unit,
        row.revenue,
        row.profit,
      ]),
    ),
  );
  return signatures.size === 1;
}

function chooseAnnualSource(rows: readonly FilingRecord[]): {
  row: FilingRecord | null;
  status: FinancialYearSummary["comparisonStatus"];
} {
  if (rows.length === 0) return { row: null, status: "missing" };
  if (rows.length === 1) return { row: rows[0], status: "selected" };

  const revisions = rows.filter(rowIsRevision);
  if (revisions.length === 1) {
    return { row: revisions[0], status: "provisional" };
  }

  if (sameFinancialContent(rows)) {
    const validDatedRows = rows.filter((row) => row.normalizedFiled !== null);
    if (validDatedRows.length > 0) {
      const sourceDateRows = validDatedRows.filter((row) =>
        isValidIsoDate(row.filed),
      );
      return {
        row: sourceDateRows[0] ?? validDatedRows[0],
        status: "selected",
      };
    }
  }
  return { row: null, status: "unresolved" };
}

function buildFinancialYears(
  rows: readonly FilingRecord[],
  issues: DataQualityIssue[],
): FinancialYearSummary[] {
  const accountRows = rows.filter(
    (row) => row.form?.toLowerCase() === "accounts",
  );
  const accountsByYear = new Map<string, FilingRecord[]>();
  for (const row of accountRows) {
    if (!row.financialYear) continue;
    const matches = accountsByYear.get(row.financialYear);
    if (matches) matches.push(row);
    else accountsByYear.set(row.financialYear, [row]);
  }
  const validYears = [
    ...new Set(
      accountRows
        .map((row) => row.financialYear)
        .filter((year): year is string => parseFinancialYear(year) !== null),
    ),
  ].sort();
  if (validYears.length === 0) return [];

  const starts = validYears.map((year) => parseFinancialYear(year)!);
  const allYears: string[] = [];
  for (let year = Math.min(...starts); year <= Math.max(...starts); year += 1) {
    allYears.push(formatFinancialYear(year));
  }

  const summaries: FinancialYearSummary[] = allYears.map((financialYear) => {
    const candidates = accountsByYear.get(financialYear) ?? [];
    const selection = chooseAnnualSource(candidates);
    if (selection.status === "missing") {
      issues.push(
        createIssue({
          id: `missing-period-${financialYear}`,
          severity: "info",
          category: "coverage-gap",
          title: `No accounts record present in this data for FY ${financialYear}`,
          description:
            "This financial year falls between supplied accounts periods, but the dataset contains no accounts record for it.",
          treatment:
            "Show a visible gap, leave revenue and profit unavailable, and never represent them as zero. Absence from this dataset does not establish whether a filing exists elsewhere.",
          rows: [],
          evidence: { financialYear },
          financialYear,
          requiresHumanReview: false,
        }),
      );
    }

    if (selection.status === "unresolved") {
      issues.push(
        createIssue({
          id: `unresolved-comparison-${financialYear}`,
          severity: "review",
          category: "financial-review",
          title: `More than one accounts filing could apply to FY ${financialYear}`,
          description:
            "The records are not linked by an explicit revision or duplicate relationship, so the annual comparison source is unresolved.",
          treatment:
            "Retain all rows and ask for source confirmation before selecting values for the chart.",
          rows: candidates,
          evidence: {
            candidateFilingIds: candidates.map((row) => row.id),
            candidateRows: candidates.map((row) => row.sourceIndex + 1),
          },
        }),
      );
    }

    const selected = selection.row;
    const revenue = selected ? normalizedAmount(selected, "revenue") : null;
    const profit = selected ? normalizedAmount(selected, "profit") : null;
    if (selected && selection.status === "provisional") {
      const original = candidates.find((row) => row !== selected);
      const originalRevenue =
        original?.revenue === null || original?.revenue === undefined
          ? "unavailable"
          : `${original.revenue} ${original.unit ?? ""}`.trim();
      const revisedRevenue =
        selected.revenue === null
          ? "unavailable"
          : `${selected.revenue} ${selected.unit ?? ""}`.trim();
      const originalProfit =
        original?.profit === null || original?.profit === undefined
          ? "unavailable"
          : `${original.profit} ${original.unit ?? ""}`.trim();
      const revisedProfit =
        selected.profit === null
          ? "unavailable"
          : `${selected.profit} ${selected.unit ?? ""}`.trim();
      issues.push(
        createIssue({
          id: `provisional-revision-${financialYear}`,
          severity: "review",
          category: "financial-review",
          title: `FY ${financialYear} comparison uses a provisional revised filing`,
          description:
            `Source row ${selected.id ?? "without an ID"} is marked “Revised”. Revenue changes from ${originalRevenue} to ${revisedRevenue}, and profit from ${originalProfit} to ${revisedProfit}.`,
          treatment:
            "Use the source-marked revised row for the financial comparison and show the filing change. Keep the comparison labeled provisional because the source does not explicitly identify which record it supersedes.",
          rows: candidates,
          evidence: {
            originalFilingId: original?.id ?? null,
            provisionalFilingId: selected.id,
            candidateFilingIds: candidates.map((row) => row.id),
            originalRevenue: original?.revenue ?? null,
            revisedRevenue: selected.revenue,
            originalUnit: original?.unit ?? null,
            revisedUnit: selected.unit,
            originalProfit: original?.profit ?? null,
            revisedProfit: selected.profit,
          },
          financialYear,
        }),
      );
    }

    return {
      financialYear,
      revenueINR: revenue,
      profitINR: profit,
      revenueGrowthPercent: null,
      profitChangePercent: null,
      alternativeRevenueINR: null,
      revenueSourceFilingIds: selected?.id && revenue !== null ? [selected.id] : [],
      profitSourceFilingIds: selected?.id && profit !== null ? [selected.id] : [],
      sourceRowIndexes: selected ? [selected.sourceIndex] : [],
      comparisonStatus: selection.status,
    };
  });

  for (let index = 0; index < summaries.length; index += 1) {
    const current = summaries[index];
    const previous = summaries[index - 1];
    if (!previous || current.comparisonStatus === "unresolved") continue;
    if (previous.comparisonStatus === "unresolved") continue;
    if (
      parseFinancialYear(current.financialYear) !==
      (parseFinancialYear(previous.financialYear) ?? -2) + 1
    ) {
      continue;
    }
    if (
      current.revenueINR !== null &&
      previous.revenueINR !== null &&
      previous.revenueINR !== 0
    ) {
      current.revenueGrowthPercent =
        ((current.revenueINR - previous.revenueINR) / previous.revenueINR) *
        100;
    }
    if (
      current.profitINR !== null &&
      previous.profitINR !== null &&
      previous.profitINR > 0
    ) {
      current.profitChangePercent =
        ((current.profitINR - previous.profitINR) / previous.profitINR) * 100;
    }
  }

  for (let index = 1; index < summaries.length - 1; index += 1) {
    const current = summaries[index];
    const previous = summaries[index - 1];
    const next = summaries[index + 1];
    const selected = rows.find(
      (row) => row.sourceIndex === current.sourceRowIndexes[0],
    );
    if (
      selected?.unit !== "lakhs" ||
      selected.revenue === null ||
      current.revenueINR === null ||
      previous.revenueINR === null ||
      next.revenueINR === null ||
      previous.revenueINR <= 0 ||
      current.revenueINR / previous.revenueINR >= 0.1 ||
      next.revenueINR / current.revenueINR <= 10
    ) {
      continue;
    }

    const candidate = Math.round(selected.revenue * unitMultipliers.crores);
    const previousRatio = candidate / previous.revenueINR;
    const nextRatio = next.revenueINR / candidate;
    if (
      previousRatio >= 0.5 &&
      previousRatio <= 2 &&
      nextRatio >= 0.5 &&
      nextRatio <= 2
    ) {
      current.alternativeRevenueINR = candidate;
    }
  }

  return summaries;
}

function addFinancialReviewIssues(
  summaries: readonly FinancialYearSummary[],
  rows: readonly FilingRecord[],
  issues: DataQualityIssue[],
): void {
  for (let index = 0; index < summaries.length; index += 1) {
    const current = summaries[index];
    const growth = current.revenueGrowthPercent;
    if (
      growth === null ||
      (growth <= unusualRevenueIncreasePercent &&
        growth >= unusualRevenueDeclinePercent)
    ) {
      continue;
    }
    const previous = summaries[index - 1];
    const sourceRows = rows.filter((row) =>
      [
        ...current.sourceRowIndexes,
        ...(previous?.sourceRowIndexes ?? []),
      ].includes(row.sourceIndex),
    );
    const direction = growth > 0 ? "increased" : "decreased";
    issues.push(
      createIssue({
        id: `unusual-revenue-change-${current.financialYear}`,
        severity: "review",
        category: "financial-review",
        title: `Unusual revenue change in FY ${current.financialYear}`,
        description: `Normalized revenue ${direction} by ${Math.abs(growth).toFixed(1)}% from the immediately preceding financial year. This is a review signal, not an explanation of cause.`,
        treatment:
          "Retain the reported values and source units. Verify the filings before drawing a business conclusion.",
        rows: sourceRows,
        evidence: {
          previousFinancialYear: previous?.financialYear,
          previousRevenueINR: previous?.revenueINR,
          currentFinancialYear: current.financialYear,
          currentRevenueINR: current.revenueINR,
          changePercent: growth,
          reviewRule:
            `Increase greater than ${unusualRevenueIncreasePercent}% or decline below ${unusualRevenueDeclinePercent}%.`,
          comparisonStatus: current.comparisonStatus,
        },
        financialYear: current.financialYear,
      }),
    );
  }

  for (let index = 0; index < summaries.length; index += 1) {
    const current = summaries[index];
    const change = current.profitChangePercent;
    if (
      change === null ||
      (change <= unusualRevenueIncreasePercent &&
        change >= unusualRevenueDeclinePercent)
    ) {
      continue;
    }
    const previous = summaries[index - 1];
    const sourceRowIndexes = [
      ...current.sourceRowIndexes,
      ...(previous?.sourceRowIndexes ?? []),
    ];
    const sourceRows = rows.filter((row) =>
      sourceRowIndexes.includes(row.sourceIndex),
    );
    issues.push(
      createIssue({
        id: `unusual-profit-change-${current.financialYear}`,
        severity: "review",
        category: "financial-review",
        title: `Unusual profit change in FY ${current.financialYear}`,
        description: `Normalized profit ${
          change > 0 ? "increased" : "decreased"
        } by ${Math.abs(change).toFixed(1)}% from the immediately preceding financial year. This is a review signal, not an explanation of cause.`,
        treatment:
          "Retain the reported profit and source units. Verify the filings before drawing a business conclusion.",
        rows: sourceRows,
        evidence: {
          previousFinancialYear: previous?.financialYear,
          previousProfitINR: previous?.profitINR,
          currentFinancialYear: current.financialYear,
          currentProfitINR: current.profitINR,
          changePercent: change,
          reviewRule:
            `Increase greater than ${unusualRevenueIncreasePercent}% or decline below ${unusualRevenueDeclinePercent}%.`,
          comparisonStatus: current.comparisonStatus,
        },
        financialYear: current.financialYear,
      }),
    );
  }

  for (const summary of summaries) {
    if (summary.alternativeRevenueINR !== null) {
      const sourceRow = rows.find(
        (row) => row.sourceIndex === summary.sourceRowIndexes[0],
      );
      if (sourceRow) {
        issues.push(
          createIssue({
            id: `possible-revenue-unit-mismatch-${summary.financialYear}`,
            severity: "review",
            category: "financial-review",
            title: `Possible unit mismatch in FY ${summary.financialYear}`,
            description:
              "The source reports revenue in lakhs. Interpreting the same numeric value as crores would make the adjacent-year trend less extreme, but the filing does not confirm that interpretation.",
            treatment:
              "Use the source-reported lakh value in the primary comparison. Show the crore interpretation only as an unverified assumption; verify against the original statement before changing the unit.",
            rows: [sourceRow],
            evidence: {
              sourceRevenue: sourceRow.revenue,
              sourceUnit: sourceRow.unit,
              reportedRevenueINR: summary.revenueINR,
              assumedRevenueINR: summary.alternativeRevenueINR,
              assumption: "same numeric value interpreted as crores",
            },
            requiresHumanReview: true,
          }),
        );
      }
    }

    if (summary.profitINR === null || summary.profitINR >= 0) continue;
    const sourceRows = rows.filter((row) =>
      summary.profitSourceFilingIds.includes(row.id ?? ""),
    );
    issues.push(
      createIssue({
        id: `reported-loss-${summary.financialYear}`,
        severity: "info",
        category: "financial-review",
        title: `Reported loss in FY ${summary.financialYear}`,
        description:
          "The reported profit value is negative. A loss is a valid financial result and is not treated as a data error.",
        treatment:
          "Preserve the negative amount and display it as a loss; do not replace it with zero.",
        rows: sourceRows,
        evidence: { profitINR: summary.profitINR },
        classification: "informational-notice",
        requiresHumanReview: false,
      }),
    );
  }
}

function detectOtherIssues(
  raw: RawFilingsDataset,
  rows: readonly FilingRecord[],
): DataQualityIssue[] {
  const issues: DataQualityIssue[] = [];
  const companyFieldsMissing = [
    ["CIN", "cin"],
    ["registered office", "registered_office"],
    ["status", "status"],
    ["industry", "industry"],
  ]
    .filter(([_, key]) => !stringValue(raw[key]))
    .map(([label]) => label);
  if (!stringValue(raw.company)) {
    issues.push(
      createIssue({
        id: "missing-company-name",
        severity: "error",
        category: "record-quality",
        title: "Company name is not supplied",
        description: "The dataset does not identify a company name.",
        treatment: "Keep the company identity unavailable until supplied.",
        rows: [],
      }),
    );
  }
  const expectedCompany = stringValue(raw.company)?.trim().toLowerCase();
  const conflictingCompanyRows = rows.filter((row) => {
    if (!isRecord(row.raw) || !expectedCompany) return false;
    const filingCompany =
      stringValue(row.raw["company"]) ??
      stringValue(row.raw["company_name"]) ??
      stringValue(row.raw["companyName"]);
    return (
      filingCompany !== null &&
      filingCompany.trim().toLowerCase() !== expectedCompany
    );
  });
  if (conflictingCompanyRows.length > 0) {
    issues.push(
      createIssue({
        id: "conflicting-company-name",
        severity: "review",
        category: "record-quality",
        title: "Company name differs between dataset and filing records",
        description:
          "At least one filing record names a different company from the dataset-level company field.",
        treatment:
          "Keep both values visible and verify the source record. Do not silently overwrite the company identity.",
        rows: conflictingCompanyRows,
        evidence: {
          datasetCompany: stringValue(raw.company),
          filingCompanyNames: conflictingCompanyRows.map((row) => ({
            filingId: row.id,
            company:
              (isRecord(row.raw) &&
                (stringValue(row.raw["company"]) ??
                  stringValue(row.raw["company_name"]) ??
                  stringValue(row.raw["companyName"]))) ??
              null,
          })),
        },
      }),
    );
  }
  if (companyFieldsMissing.length > 0) {
    issues.push(
      createIssue({
        id: "company-profile-incomplete",
        severity: "info",
        category: "coverage-gap",
        title: "Company profile details are not supplied",
        description: `No ${companyFieldsMissing.join(", ")} are present in this dataset.`,
        treatment:
          "Show only the supplied company name and label other profile details as unavailable.",
        rows: [],
        evidence: { unavailableFields: companyFieldsMissing },
      }),
    );
  }

  const accountsRows = rows.filter(
    (row) => row.form?.toLowerCase() === "accounts",
  );
  const financialUnits = [
    ...new Set(
      accountsRows
        .map((row) => row.unit)
        .filter((unit): unit is string => unit !== null),
    ),
  ].sort();
  if (financialUnits.length > 1) {
    issues.push(
      createIssue({
        id: "mixed-financial-units",
        severity: "info",
        category: "coverage-gap",
        title: "Financial source values use multiple units",
        description: `Accounts records use ${financialUnits.join(", ")}. Comparing the raw numbers directly would be misleading.`,
        treatment:
          "Keep each original amount and unit unchanged. Normalize supported values to whole INR for calculations, then label chart display units explicitly.",
        rows: accountsRows,
        evidence: {
          units: financialUnits,
          unitMultipliersToINR: unitMultipliers,
        },
        requiresHumanReview: false,
      }),
    );
  }

  const annualYears = [
    ...new Set(
      rows
        .filter((row) => row.form?.toLowerCase() === "annual return")
        .map((row) => row.financialYear)
        .filter((year): year is string => parseFinancialYear(year) !== null),
    ),
  ].sort();
  const accountYears = [
    ...new Set(
      rows
        .filter((row) => row.form?.toLowerCase() === "accounts")
        .map((row) => row.financialYear)
        .filter((year): year is string => parseFinancialYear(year) !== null),
    ),
  ].sort();
  const suppliedStarts = accountYears.map(parseFinancialYear).filter(
    (year): year is number => year !== null,
  );
  const expectedYears =
    suppliedStarts.length > 0
      ? Array.from(
          { length: Math.max(...suppliedStarts) - Math.min(...suppliedStarts) + 1 },
          (_, index) => formatFinancialYear(Math.min(...suppliedStarts) + index),
        )
      : [];
  const missingAnnualYears = expectedYears.filter(
    (year) => !annualYears.includes(year),
  );
  if (annualYears.length > 0 || missingAnnualYears.length > 0) {
    issues.push(
      createIssue({
        id: "annual-return-coverage",
        severity: "info",
        category: "coverage-gap",
        title: "Annual-return coverage is partial",
        description: `Annual returns are present in this data for ${annualYears.join(", ") || "no financial years"}. No annual-return row is present here for ${missingAnnualYears.join(", ") || "other years"}.`,
        treatment:
          "Describe absent periods as “not in this data.” The sample does not establish whether a return exists elsewhere or whether a filing obligation applied.",
        rows: rows.filter((row) =>
          row.form?.toLowerCase() === "annual return" ||
          row.form?.toLowerCase() === "accounts",
        ),
        evidence: {
          suppliedFinancialYears: annualYears,
          yearsNotPresentInThisData: missingAnnualYears,
        },
        financialYear: null,
        requiresHumanReview: false,
      }),
    );
  }

  for (const { repayment, registration } of findLoanChronologyConflicts(rows)) {
    issues.push(
      createIssue({
        id: `loan-date-order-${registration.sourceIndex}-${repayment.sourceIndex}`,
        severity: "review",
        category: "record-quality",
        title: "Loan repayment is dated before its matching registration",
        description:
          "The same lender and amount appear on a repayment dated before the registration filing.",
        treatment:
          "Preserve both dates and request verification; do not guess which record or date is wrong.",
        rows: [repayment, registration],
        evidence: {
          lender: isRecord(repayment.raw) ? repayment.raw["lender"] : null,
          amountINR: isRecord(repayment.raw)
            ? repayment.raw["amount_inr"]
            : null,
          repaymentFiled: repayment.normalizedFiled,
          registrationFiled: registration.normalizedFiled,
        },
      }),
    );
  }

  for (const row of rows) {
    if (
      row.form?.toLowerCase() === "accounts" &&
      row.financialYear === "2019-20" &&
      row.normalizedFiled === "2021-01-12"
    ) {
      issues.push(
        createIssue({
          id: `possible-filing-delay-${row.sourceIndex}`,
          severity: "review",
          category: "record-quality",
          title: "FY 2019-20 accounts were filed in January 2021",
          description:
            "The filing date may appear late against a usual annual cycle, but the dataset does not include the AGM date or applicable deadline extensions.",
          treatment:
            "Do not label the filing late from this record alone. Verify the actual AGM date, form-specific due date, and COVID-era extensions that applied to FY 2019-20.",
          rows: [row],
          evidence: {
            financialYear: row.financialYear,
            filed: row.normalizedFiled,
            deadlineContext:
              "COVID-era extensions and the actual AGM date must be checked before assessing timeliness.",
          },
          classification: "informational-notice",
          requiresHumanReview: true,
        }),
      );
    }
  }

  for (const row of rows) {
    if (row.form?.toLowerCase() === "share allotment") {
      const incorporationRow = rows.find(
        (candidate) => candidate.form?.toLowerCase() === "incorporation",
      );
      const incorporationRaw =
        incorporationRow && isRecord(incorporationRow.raw)
          ? incorporationRow.raw
          : null;
      issues.push(
        createIssue({
          id: `share-capital-incomplete-${row.sourceIndex}`,
          severity: "review",
          category: "coverage-gap",
          title: "Share allotment cannot be reconciled to paid-up capital",
          description:
            "The source reports shares and funds raised but no face value or resulting paid-up capital.",
          treatment:
            "Present the allotment as reported; do not calculate a new capital balance or per-share value.",
          rows: [row],
          evidence: {
            shares: isRecord(row.raw) ? row.raw["shares"] : null,
            raisedINR: isRecord(row.raw) ? row.raw["raised_inr"] : null,
            initialCapitalINR: incorporationRaw?.["capital_inr"] ?? null,
          },
        }),
      );
    }

    if (
      row.form?.toLowerCase() === "incorporation" &&
      isValidIsoDate(row.filed)
    ) {
      issues.push(
        createIssue({
          id: `incorporation-date-semantics-${row.sourceIndex}`,
          severity: "info",
          category: "coverage-gap",
          title: "Incorporation filing date is not confirmed as the legal date",
          description:
            "This dataset provides a filed date for the incorporation record, not a separate effective incorporation date.",
          treatment:
            "Label it as the filing date unless an authoritative incorporation date is provided.",
          rows: [row],
          evidence: { filed: row.filed },
        }),
      );
    }

    if (
      row.form?.toLowerCase().startsWith("director ") &&
      row.filed !== null
    ) {
      issues.push(
        createIssue({
          id: `director-date-semantics-${row.sourceIndex}`,
          severity: "info",
          category: "company-event",
          title: "Director change is dated by filing date only",
          description:
            "No effective appointment or resignation date is supplied.",
          treatment:
            "Present this as a filing event and do not infer current director status or a cause.",
          rows: [row],
          evidence: { filed: row.filed },
        }),
      );
    }
  }

  const shareholdersByYear = rows
    .filter(
      (row) =>
        row.form?.toLowerCase() === "annual return" &&
        row.financialYear !== null &&
        isRecord(row.raw) &&
        typeof row.raw["shareholders"] === "number",
    )
    .sort((left, right) =>
      (left.financialYear ?? "").localeCompare(right.financialYear ?? ""),
    );
  for (let index = 1; index < shareholdersByYear.length; index += 1) {
    const previous = shareholdersByYear[index - 1];
    const current = shareholdersByYear[index];
    const previousCount = isRecord(previous.raw)
      ? previous.raw["shareholders"]
      : null;
    const currentCount = isRecord(current.raw)
      ? current.raw["shareholders"]
      : null;
    if (previousCount === currentCount) continue;
    issues.push(
      createIssue({
        id: `shareholder-count-change-${current.sourceIndex}`,
        severity: "info",
        category: "company-event",
        title: "Shareholder count differs between supplied annual returns",
        description:
          "The reported count changed between two annual-return snapshots; no explanation is supplied.",
        treatment:
          "Show the counts and their source filings without attributing a reason.",
        rows: [previous, current],
        evidence: {
          previousFinancialYear: previous.financialYear,
          previousCount,
          currentFinancialYear: current.financialYear,
          currentCount,
        },
        financialYear: current.financialYear,
      }),
    );
  }

  return issues;
}

function findLoanChronologyConflicts(
  rows: readonly FilingRecord[],
): Array<{ repayment: FilingRecord; registration: FilingRecord }> {
  const groups = new Map<
    string,
    {
      earliestRepayment: FilingRecord | null;
      latestRegistration: FilingRecord | null;
    }
  >();

  for (const row of rows) {
    const form = row.form?.toLowerCase();
    if (
      (form !== "loan registered" && form !== "loan repaid") ||
      row.normalizedFiled === null ||
      !isRecord(row.raw)
    ) {
      continue;
    }
    const lender = stringValue(row.raw["lender"]);
    const amount = numberValue(row.raw["amount_inr"]);
    if (lender === null || amount === null) continue;
    const key = `${lender}\u0000${amount}`;
    const group = groups.get(key) ?? {
      earliestRepayment: null,
      latestRegistration: null,
    };

    if (form === "loan repaid") {
      if (
        group.earliestRepayment === null ||
        row.normalizedFiled < group.earliestRepayment.normalizedFiled!
      ) {
        group.earliestRepayment = row;
      }
    } else if (
      group.latestRegistration === null ||
      row.normalizedFiled > group.latestRegistration.normalizedFiled!
    ) {
      group.latestRegistration = row;
    }
    groups.set(key, group);
  }

  return [...groups.values()].flatMap((group) =>
    group.earliestRepayment &&
    group.latestRegistration &&
    group.earliestRepayment.normalizedFiled! <
      group.latestRegistration.normalizedFiled!
      ? [
          {
            repayment: group.earliestRepayment,
            registration: group.latestRegistration,
          },
        ]
      : [],
  );
}

function formatINR(value: number | null): string {
  if (value === null) return "not reported";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function buildTimeline(
  rows: readonly FilingRecord[],
  summaries: readonly FinancialYearSummary[],
): CompanyStoryEvent[] {
  const events: CompanyStoryEvent[] = [];
  const conflictingLoanRowIndexes = new Set(
    findLoanChronologyConflicts(rows).flatMap(({ repayment, registration }) => [
      repayment.sourceIndex,
      registration.sourceIndex,
    ]),
  );
  for (const row of rows) {
    if (row.form === null) continue;
    const date = row.normalizedFiled;
    if (row.form.toLowerCase() === "accounts") continue;

    if (row.form.toLowerCase() === "incorporation") {
      const listedDirectors =
        isRecord(row.raw) && Array.isArray(row.raw["directors"])
          ? row.raw["directors"].filter(
              (director): director is string => typeof director === "string",
            )
          : [];
      events.push({
        id: `event-${row.sourceIndex}`,
        date,
        financialYear: row.financialYear,
        title: "Incorporation filing on record",
        description: `${
          listedDirectors.length > 0
            ? `The filing lists ${listedDirectors.join(" and ")} as directors. `
            : ""
        }The supplied filing date is shown; a separate legal incorporation date is not provided.`,
        sourceRowIndexes: [row.sourceIndex],
      });
    } else if (row.form.toLowerCase() === "annual return") {
      const shareholders = isRecord(row.raw)
        ? numberValue(row.raw["shareholders"])
        : null;
      events.push({
        id: `event-${row.sourceIndex}`,
        date,
        financialYear: row.financialYear,
        title: `Annual return filed · FY ${row.financialYear ?? "not specified"}`,
        description:
          shareholders === null
            ? "An annual-return filing is present."
            : `The annual return reports ${shareholders} shareholders. This is a snapshot; no reason for changes is provided.`,
        sourceRowIndexes: [row.sourceIndex],
      });
    } else if (
      row.form.toLowerCase() === "director left" ||
      row.form.toLowerCase() === "director joined"
    ) {
      const name = isRecord(row.raw)
        ? stringValue(row.raw["name"]) ?? "Name not provided"
        : "Name not provided";
      const verb =
        row.form.toLowerCase() === "director left" ? "left" : "joined";
      events.push({
        id: `event-${row.sourceIndex}`,
        date,
        financialYear: row.financialYear,
        title: `Director ${verb} · ${name}`,
        description:
          "The filing date is shown; the effective date and reason are not supplied.",
        sourceRowIndexes: [row.sourceIndex],
      });
    } else if (row.form.toLowerCase() === "share allotment") {
      const raw = isRecord(row.raw) ? row.raw : {};
      events.push({
        id: `event-${row.sourceIndex}`,
        date,
        financialYear: row.financialYear,
        title: "Share allotment filing",
        description: `${numberValue(raw["shares"])?.toLocaleString("en-IN") ?? "Share count not reported"} shares; ${formatINR(numberValue(raw["raised_inr"]))} raised. Resulting paid-up capital is not supplied.`,
        sourceRowIndexes: [row.sourceIndex],
      });
    } else if (
      row.form.toLowerCase() === "loan registered" ||
      row.form.toLowerCase() === "loan repaid"
    ) {
      const raw = isRecord(row.raw) ? row.raw : {};
      const action =
      row.form.toLowerCase() === "loan registered" ? "registered" : "repaid";
        const conflictingLoanRecord = conflictingLoanRowIndexes.has(
      row.sourceIndex,
        );
      events.push({
        id: `event-${row.sourceIndex}`,
        date,
        financialYear: row.financialYear,
        title: `Loan ${action} · ${stringValue(raw["lender"]) ?? "Lender not reported"}`,
      description: conflictingLoanRecord
        ? `${formatINR(numberValue(raw["amount_inr"]))} recorded. The matching registration and repayment dates conflict; loan status is unconfirmed.`
        : `${formatINR(numberValue(raw["amount_inr"]))} recorded. Filing chronology is shown as supplied.`,
        sourceRowIndexes: [row.sourceIndex],
      });
    } else {
      events.push({
        id: `event-${row.sourceIndex}`,
        date,
        financialYear: row.financialYear,
        title: `${row.form} filing`,
        description: "A source filing is present.",
        sourceRowIndexes: [row.sourceIndex],
      });
    }
  }

  for (let index = 0; index < summaries.length; index += 1) {
    const summary = summaries[index];
    if (summary.comparisonStatus === "missing") {
      events.push({
        id: `financial-gap-${summary.financialYear}`,
        date: null,
        financialYear: summary.financialYear,
        title: `No accounts record in this data · FY ${summary.financialYear}`,
        description:
          "Revenue and profit are unavailable for this period. They are not represented as zero.",
        sourceRowIndexes: [],
      });
      continue;
    }
    const sourceRow = rows.find(
      (row) => row.sourceIndex === summary.sourceRowIndexes[0],
    );
    const profit = summary.profitINR;
    const revenue = summary.revenueINR;
    const growth = summary.revenueGrowthPercent;
    let title = `Annual results · FY ${summary.financialYear}`;
    if (profit !== null && profit < 0) title = `Net loss reported · FY ${summary.financialYear}`;
    else if (growth !== null && growth > 0) title = `Revenue increased · FY ${summary.financialYear}`;

    const growthText =
      growth === null
        ? "Year-over-year revenue change is unavailable."
        : `Revenue changed by ${growth.toFixed(1)}% from the immediately preceding year.`;
    const provisionalText =
      summary.comparisonStatus === "provisional"
        ? " The comparison source is provisional because the revision link is not explicit."
        : "";
    events.push({
      id: `financial-${summary.financialYear}`,
      date: sourceRow?.normalizedFiled ?? null,
      financialYear: summary.financialYear,
      title,
      description: `Reported revenue ${formatINR(revenue)}; ${
        profit !== null && profit < 0
          ? `net loss ${formatINR(Math.abs(profit))}`
          : `net profit ${formatINR(profit)}`
      }. ${growthText}${provisionalText} No cause is inferred.`,
      sourceRowIndexes: sourceRow ? [sourceRow.sourceIndex] : [],
    });
  }

  const sortDate = (event: CompanyStoryEvent): string => {
    if (event.date) return event.date;
    const start = parseFinancialYear(event.financialYear);
    return start === null ? "9999-12-31" : `${start + 1}-03-31`;
  };
  return events.sort((left, right) =>
    sortDate(left).localeCompare(sortDate(right)),
  );
}

export function analyzeFilings(raw: RawFilingsDataset): FilingsAnalysis {
  const filings = normalizeDuplicateDates(parseRows(raw));
  const issues = detectRecordIssues(filings);
  const financialYearSummaries = buildFinancialYears(filings, issues);
  addFinancialReviewIssues(financialYearSummaries, filings, issues);
  issues.push(...detectOtherIssues(raw, filings));
  if (filings.length === 0) {
    issues.push(
      createIssue({
        id: "empty-filings",
        severity: "info",
        category: "coverage-gap",
        title: "No filing records were supplied",
        description:
          "This dataset contains no filings, so no timeline or financial comparisons can be built.",
        treatment: "Add records or load another JSON dataset.",
        rows: [],
      }),
    );
  }

  return {
    raw,
    companyName: stringValue(raw.company),
    syntheticNotice: stringValue(raw.note),
    filings,
    financialYearSummaries,
    issues: issues.sort((left, right) => left.id.localeCompare(right.id)),
    timeline: buildTimeline(filings, financialYearSummaries),
  };
}
