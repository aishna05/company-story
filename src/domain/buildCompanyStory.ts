import { calculateFinancialYears } from "./calculations";
import { detectDataQualityIssues } from "./anomalyDetection";
import { buildCompanyTimeline } from "./buildCompanyTimeline";
import { summarizeDataQualityIssues } from "./dataQualitySummary";
import { normalizeFinancialStatements } from "./normalizeFinancials";
import type {
  CompanyStory,
  RawAnomalyManifest,
  RawCompanyDataset,
  ValidatedCompanyDataset,
} from "./types";

export function buildCompanyStory(input: {
  rawDataset: RawCompanyDataset;
  rawManifest: RawAnomalyManifest;
  dataset: ValidatedCompanyDataset;
}): CompanyStory {
  const normalizedFinancialStatements = normalizeFinancialStatements(
    input.dataset.filings,
  );
  const financialCalculations = calculateFinancialYears({
    financialYears: input.dataset.datasetMetadata.financialYears,
    financialComparisonSources:
      input.dataset.datasetMetadata.financialComparisonSources,
    filings: input.dataset.filings,
    normalizedStatements: normalizedFinancialStatements,
  });
  const companyTimeline = buildCompanyTimeline(
    input.dataset,
    financialCalculations.financialYearSummaries,
  );
  const dataQualityIssues = detectDataQualityIssues(input.dataset);

  return {
    raw: {
      dataset: input.rawDataset,
      manifest: input.rawManifest,
    },
    validated: input.dataset,
    normalizedFinancialStatements,
    insights: {
      ...financialCalculations,
      companyTimeline,
      dataQualityIssues,
      dataQualitySummary: summarizeDataQualityIssues(dataQualityIssues),
    },
  };
}
