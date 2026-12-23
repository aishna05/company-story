export type FilingUnit = "rupees" | "lakhs" | "crores";
export type IssueSeverity = "error" | "review" | "info";
export type IssueCategory =
  | "record-quality"
  | "financial-review"
  | "coverage-gap"
  | "company-event";
export type IssueClassification =
  | "confirmed-data-quality-problem"
  | "unusual-financial-pattern"
  | "informational-notice";

export interface RawFilingsDataset {
  note?: string;
  company?: string;
  filings: readonly unknown[];
  [key: string]: unknown;
}

export interface FilingRecord {
  sourceIndex: number;
  sourceKey: string;
  raw: unknown;
  id: string | null;
  form: string | null;
  filed: string | null;
  normalizedFiled: string | null;
  financialYear: string | null;
  unit: string | null;
  revenue: number | null;
  profit: number | null;
  recordErrors: readonly string[];
}

export interface DataQualityIssue {
  id: string;
  severity: IssueSeverity;
  category: IssueCategory;
  classification: IssueClassification;
  title: string;
  description: string;
  treatment: string;
  financialYear: string | null;
  requiresHumanReview: boolean;
  affectedRowIndexes: readonly number[];
  sourceFilingIds: readonly string[];
  evidence: Readonly<Record<string, unknown>>;
}

export type ComparisonStatus =
  | "selected"
  | "provisional"
  | "unresolved"
  | "missing";

export interface FinancialYearSummary {
  financialYear: string;
  revenueINR: number | null;
  profitINR: number | null;
  revenueGrowthPercent: number | null;
  profitChangePercent: number | null;
  alternativeRevenueINR: number | null;
  revenueSourceFilingIds: readonly string[];
  profitSourceFilingIds: readonly string[];
  sourceRowIndexes: readonly number[];
  comparisonStatus: ComparisonStatus;
}

export interface CompanyStoryEvent {
  id: string;
  date: string | null;
  financialYear: string | null;
  title: string;
  description: string;
  sourceRowIndexes: readonly number[];
}

export interface FilingsAnalysis {
  raw: RawFilingsDataset;
  companyName: string | null;
  syntheticNotice: string | null;
  filings: readonly FilingRecord[];
  financialYearSummaries: readonly FinancialYearSummary[];
  issues: readonly DataQualityIssue[];
  timeline: readonly CompanyStoryEvent[];
}
