export type FilingForm =
  | "AOC-4"
  | "MGT-7"
  | "DIR-12"
  | "PAS-3"
  | "ADT-1"
  | "INC-20A";

export type FilingNature = "event" | "original" | "revised";
export type IssueSeverity = "info" | "review" | "error";
export type DataQualityIssueType =
  | "duplicate_filing"
  | "missing_required_field"
  | "missing_financial_year"
  | "missing_financial_value"
  | "revised_filing"
  | "invalid_filing_date"
  | "negative_net_profit"
  | "unusually_large_revenue_increase"
  | "conflicting_company_information"
  | "director_change_business_event"
  | "share_capital_change_business_event";
export type DataQualityCategory =
  | "confirmed-data-quality-problem"
  | "unusual-financial-pattern"
  | "informational-business-event";
export type CurrencyCode = "INR";
export type AmountUnit = "rupee";

export type RawJsonObject = Readonly<Record<string, unknown>>;
export type RawFiling = RawJsonObject;
export type RawCompanyDataset = RawJsonObject;
export type RawAnomalyManifest = RawJsonObject;

export interface CompanyDirector {
  name: string;
  status: "current" | "resigned";
  appointedOn?: string;
  resignedOn?: string;
  sourceFilingIds: readonly string[];
  [field: string]: unknown;
}

export interface CompanyShareCapital {
  currency: CurrencyCode;
  amountUnit: AmountUnit;
  authorizedCapitalINR: number;
  paidUpCapitalINR: number;
  asOfFinancialYear?: string;
  sourceFilingIds: readonly string[];
  [field: string]: unknown;
}

export interface Company {
  id: string;
  name: string;
  cin: string;
  incorporationDate: string;
  registeredOffice: string;
  companyType: string;
  industry: string;
  currentStatus: string;
  sourceFilingIds: readonly string[];
  directors: readonly CompanyDirector[];
  shareCapital: CompanyShareCapital;
  [field: string]: unknown;
}

export interface FinancialStatement {
  dataCompleteness: "complete" | "partial";
  currency: CurrencyCode;
  amountUnit: AmountUnit;
  revenueINR?: number | null;
  otherIncomeINR?: number;
  totalIncomeINR?: number;
  operatingExpensesINR?: number;
  financeCostsINR?: number;
  depreciationAndAmortisationINR?: number;
  incomeTaxExpenseINR?: number;
  totalExpensesINR?: number;
  profitBeforeTaxINR?: number;
  netProfitINR?: number;
  cashAndCashEquivalentsINR?: number;
  tradeReceivablesINR?: number;
  propertyPlantAndEquipmentINR?: number;
  otherAssetsINR?: number;
  totalAssetsINR?: number;
  borrowingsINR?: number;
  tradePayablesINR?: number;
  otherLiabilitiesINR?: number;
  totalLiabilitiesINR?: number;
  shareCapitalINR?: number;
  reservesAndSurplusINR?: number;
  totalEquityINR?: number;
  totalLiabilitiesAndEquityINR?: number;
  [field: string]: unknown;
}

export interface DirectorChange {
  action: "appointed" | "resigned" | "particulars-updated";
  directorName: string;
  effectiveDate: string;
  [field: string]: unknown;
}

export interface CommencementDeclaration {
  commencementDate: string;
  boardResolutionDate?: string;
  [field: string]: unknown;
}

export interface ShareCapitalChange {
  currency: CurrencyCode;
  amountUnit: AmountUnit;
  previousPaidUpCapitalINR: number;
  allotmentAmountINR: number;
  newPaidUpCapitalINR: number;
  allottedShares: number;
  faceValuePerShareINR: number;
  allotmentDate: string;
  shareClass: string;
  [field: string]: unknown;
}

export interface CompanyInformationAsFiled {
  companyName: string;
  registeredOffice: string;
  companyType: string;
  [field: string]: unknown;
}

export interface Filing {
  id: string;
  form: FilingForm;
  filingNumber: string;
  filingDate: string;
  financialYear?: string;
  filingNature: FilingNature;
  summary: string;
  financials?: FinancialStatement;
  supersedesRecordId?: string;
  relatedRecordIds?: readonly string[];
  companyInformationAsFiled?: CompanyInformationAsFiled;
  directorChange?: DirectorChange;
  commencementDeclaration?: CommencementDeclaration;
  shareCapitalChange?: ShareCapitalChange;
  [field: string]: unknown;
}

export interface FinancialComparisonSource {
  financialYear: string;
  sourceFilingId: string;
  selectionReason: string;
  [field: string]: unknown;
}

export interface DatasetMetadata {
  datasetId: string;
  isSynthetic: true;
  financialYears: readonly string[];
  currency: {
    code: CurrencyCode;
    amountUnit: AmountUnit;
    [field: string]: unknown;
  };
  financialComparisonSources: readonly FinancialComparisonSource[];
  [field: string]: unknown;
}

export interface ValidatedCompanyDataset {
  datasetMetadata: DatasetMetadata;
  datasetNotice: string;
  company: Company;
  filings: readonly Filing[];
  [field: string]: unknown;
}

export interface AnomalyManifestEntry {
  anomalyId: string;
  affectedFilingId: string;
  relatedFilingIds?: readonly string[];
  anomalyType: DataQualityIssueType;
  description: string;
  expectedDetection: string;
  expectedHandling: string;
  severity: IssueSeverity;
  [field: string]: unknown;
}

export interface AnomalyManifest {
  manifestMetadata: {
    datasetId: string;
    isSynthetic: true;
    [field: string]: unknown;
  };
  anomalies: readonly AnomalyManifestEntry[];
  [field: string]: unknown;
}

export type FinancialMetric =
  | "revenueINR"
  | "otherIncomeINR"
  | "totalIncomeINR"
  | "operatingExpensesINR"
  | "financeCostsINR"
  | "depreciationAndAmortisationINR"
  | "incomeTaxExpenseINR"
  | "totalExpensesINR"
  | "profitBeforeTaxINR"
  | "netProfitINR"
  | "cashAndCashEquivalentsINR"
  | "tradeReceivablesINR"
  | "propertyPlantAndEquipmentINR"
  | "otherAssetsINR"
  | "totalAssetsINR"
  | "borrowingsINR"
  | "tradePayablesINR"
  | "otherLiabilitiesINR"
  | "totalLiabilitiesINR"
  | "shareCapitalINR"
  | "reservesAndSurplusINR"
  | "totalEquityINR"
  | "totalLiabilitiesAndEquityINR";

export interface NormalizedFinancialStatement {
  sourceFilingId: string;
  financialYear: string | null;
  filingNature: FilingNature;
  currency: CurrencyCode;
  amounts: Readonly<Record<FinancialMetric, number | null>>;
}

export type MetricUnavailableReason =
  | "missing_source"
  | "missing_statement"
  | "missing_value"
  | "zero_baseline"
  | "non_positive_baseline";

export interface SourcedMetric {
  value: number | null;
  sourceFilingIds: readonly string[];
  unavailableReason?: MetricUnavailableReason;
}

export interface FinancialYearSummary {
  financialYear: string;
  selectedFilingId: string | null;
  selectedFilingNature: FilingNature | null;
  revenueINR: SourcedMetric;
  netProfitINR: SourcedMetric;
  revenueGrowthPercent: SourcedMetric;
  profitChangePercent: SourcedMetric;
  profitMarginPercent: SourcedMetric;
  totalAssetsINR: SourcedMetric;
  totalLiabilitiesINR: SourcedMetric;
}

export type CompanyTimelineEventKind =
  | "incorporation"
  | "commencement"
  | "director-change"
  | "share-capital"
  | "financial-performance"
  | "annual-filings";

export type CompanyTimelineEventTone = "neutral" | "positive" | "negative";

export interface TimelineSourceReference {
  type: "filing" | "company-profile";
  recordId: string;
  label: string;
  form?: FilingForm;
  filingNumber?: string;
  filingDate?: string;
  filingNature?: FilingNature;
}

export interface CompanyTimelineEvent {
  id: string;
  kind: CompanyTimelineEventKind;
  tone: CompanyTimelineEventTone;
  date: string | null;
  financialYear: string | null;
  title: string;
  explanation: string;
  sourceReferences: readonly TimelineSourceReference[];
}

export interface FinancialCalculationResult {
  financialYearSummaries: readonly FinancialYearSummary[];
  missingFinancialYearFilingIds: readonly string[];
  missingFinancialYears: readonly string[];
}

export interface DataQualityIssue {
  issueId: string;
  type: DataQualityIssueType;
  severity: IssueSeverity;
  category: DataQualityCategory;
  affectedFilingId: string;
  financialYear: string | null;
  description: string;
  evidence: Readonly<Record<string, unknown>>;
  treatment: string;
  requiresHumanReview: boolean;
  sourceFilingIds: readonly string[];
  origin: "manifest" | "detector";
}

export interface DataQualitySummary {
  total: number;
  reviewable: number;
  bySeverity: Readonly<Record<IssueSeverity, number>>;
}

export interface CompanyInsights extends FinancialCalculationResult {
  companyTimeline: readonly CompanyTimelineEvent[];
  dataQualityIssues: readonly DataQualityIssue[];
  dataQualitySummary: DataQualitySummary;
}

export interface CompanyStory {
  raw: {
    dataset: RawCompanyDataset;
    manifest: RawAnomalyManifest;
  };
  validated: ValidatedCompanyDataset;
  normalizedFinancialStatements: readonly NormalizedFinancialStatement[];
  insights: CompanyInsights;
}
