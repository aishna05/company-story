import type {
  DataQualityIssue,
  DataQualitySummary,
  IssueSeverity,
} from "./types";

export function summarizeDataQualityIssues(
  issues: readonly DataQualityIssue[],
): DataQualitySummary {
  const bySeverity: Record<IssueSeverity, number> = {
    info: 0,
    review: 0,
    error: 0,
  };

  for (const issue of issues) {
    bySeverity[issue.severity] += 1;
  }

  return {
    total: issues.length,
    reviewable: bySeverity.review + bySeverity.error,
    bySeverity,
  };
}
