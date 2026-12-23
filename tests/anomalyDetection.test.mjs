import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { anomalyManifestSchema, companyDatasetSchema } from "../src/data/schema.ts";
import { detectDataQualityIssues } from "../src/domain/anomalyDetection.ts";

const rawDataset = JSON.parse(
  await readFile("public/data/company-filings.json", "utf8"),
);
const rawManifest = JSON.parse(
  await readFile("public/data/anomaly-manifest.json", "utf8"),
);
const dataset = companyDatasetSchema.parse(rawDataset);
const manifest = anomalyManifestSchema.parse(rawManifest);
const originalDatasetSnapshot = JSON.stringify(dataset);
const issues = detectDataQualityIssues(dataset);

function findIssue(type, affectedFilingId) {
  return issues.find(
    (issue) =>
      issue.type === type && issue.affectedFilingId === affectedFilingId,
  );
}

test("detects every manifest case with the expected filing and severity", () => {
  for (const expected of manifest.anomalies) {
    const detected = findIssue(
      expected.anomalyType,
      expected.affectedFilingId,
    );
    assert.ok(
      detected,
      `Missing ${expected.anomalyType} for ${expected.affectedFilingId}`,
    );
    assert.equal(detected.severity, expected.severity);
    assert.ok(detected.sourceFilingIds.includes(expected.affectedFilingId));
  }
});

test("emits deterministic unique issue IDs and preserves raw filings", () => {
  assert.equal(new Set(issues.map((issue) => issue.issueId)).size, issues.length);
  assert.deepEqual(detectDataQualityIssues(dataset), issues);
  assert.deepEqual(
    detectDataQualityIssues({
      ...dataset,
      filings: [...dataset.filings].reverse(),
    }),
    issues,
  );
  assert.equal(JSON.stringify(dataset), originalDatasetSnapshot);
  assert.equal(dataset.filings.length, 22);
});

test("keeps the duplicate's missing revenue null and points to its complete peer", () => {
  const duplicate = findIssue(
    "duplicate_filing",
    "filing-aoc4-2021-22-duplicate",
  );
  const missingRevenue = findIssue(
    "missing_financial_value",
    "filing-aoc4-2021-22-duplicate",
  );

  assert.ok(duplicate);
  assert.ok(missingRevenue);
  assert.equal(missingRevenue.evidence.observedValue, null);
  assert.ok(
    duplicate.sourceFilingIds.includes("filing-aoc4-2021-22"),
  );
  assert.equal(
    dataset.filings.find(
      (filing) => filing.id === "filing-aoc4-2021-22-duplicate",
    ).financials.revenueINR,
    null,
  );
});

test("flags the superseded revenue outlier but retains the revised comparison source", () => {
  const issue = findIssue(
    "unusually_large_revenue_increase",
    "filing-aoc4-2023-24-original",
  );

  assert.ok(issue);
  assert.equal(issue.evidence.previousSourceFilingId, "filing-aoc4-2022-23");
  assert.equal(
    issue.evidence.configuredCurrentSourceFilingId,
    "filing-aoc4-2023-24-revised",
  );
  assert.ok(issue.sourceFilingIds.includes("filing-aoc4-2023-24-revised"));
  assert.ok(issue.evidence.changePercent > 100);
});

test("classifies a negative selected result as a review pattern, not a data error", () => {
  const issue = findIssue(
    "negative_net_profit",
    "filing-aoc4-2023-24-revised",
  );

  assert.ok(issue);
  assert.equal(issue.evidence.valueINR, -1800000);
  assert.equal(issue.category, "unusual-financial-pattern");
  assert.equal(issue.requiresHumanReview, true);
});

test("labels director and share-capital changes as informational events", () => {
  const directorEvent = findIssue(
    "director_change_business_event",
    "filing-dir12-resignation",
  );
  const shareCapitalEvent = findIssue(
    "share_capital_change_business_event",
    "filing-pas3-capital",
  );

  assert.ok(directorEvent);
  assert.ok(shareCapitalEvent);
  assert.equal(directorEvent.category, "informational-business-event");
  assert.equal(shareCapitalEvent.category, "informational-business-event");
  assert.equal(directorEvent.requiresHumanReview, false);
  assert.equal(shareCapitalEvent.requiresHumanReview, false);
  assert.ok(directorEvent.sourceFilingIds.includes("filing-dir12-successor"));
  assert.ok(shareCapitalEvent.sourceFilingIds.includes("filing-pas3-2021"));
  assert.ok(
    shareCapitalEvent.sourceFilingIds.includes("filing-aoc4-2022-23"),
  );
});

test("uses restrained language and links every issue to existing source records", () => {
  const filingIds = new Set(dataset.filings.map((filing) => filing.id));

  for (const issue of issues) {
    assert.doesNotMatch(
      `${issue.description} ${issue.treatment}`,
      /\bfraud\b|\bnon-compliance\b/i,
    );
    assert.ok(issue.sourceFilingIds.length > 0);
    for (const filingId of issue.sourceFilingIds) {
      assert.ok(filingIds.has(filingId), `Unknown source filing ${filingId}`);
    }
  }
});
