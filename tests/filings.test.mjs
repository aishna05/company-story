import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parseDatasetEnvelope } from "../src/data/filingsSchema.ts";
import { serializeOriginalFilings } from "../src/data/datasetDownload.ts";
import { analyzeFilings } from "../src/domain/analyzeFilings.ts";

const sourceText = await readFile("public/data/filings.json", "utf8");
const rawDataset = parseDatasetEnvelope(JSON.parse(sourceText));
const originalSnapshot = JSON.stringify(rawDataset);
const analysis = analyzeFilings(rawDataset);

function summaryFor(financialYear) {
  const summary = analysis.financialYearSummaries.find(
    (item) => item.financialYear === financialYear,
  );
  assert.ok(summary, `Expected summary for FY ${financialYear}`);
  return summary;
}

function issueById(id) {
  const issue = analysis.issues.find((item) => item.id === id);
  assert.ok(issue, `Expected issue ${id}`);
  return issue;
}

test("keeps all source rows while counting duplicate filing IDs once", () => {
  assert.equal(analysis.filings.length, 19);
  assert.equal(new Set(analysis.filings.map((row) => row.id)).size, 18);
  assert.equal(JSON.stringify(analysis.raw), originalSnapshot);

  const duplicate = issueById("duplicate-id-S1081");
  assert.equal(duplicate.evidence.occurrenceCount, 2);
  assert.deepEqual(duplicate.sourceFilingIds, ["S1081"]);
  assert.equal(summaryFor("2018-19").revenueINR, 21_470_000);
});

test("normalizes S1081 for display only when its duplicate has an identical ISO date", () => {
  const malformedOccurrence = analysis.filings.find(
    (row) => row.filed === "29/10/2019",
  );
  assert.ok(malformedOccurrence);
  assert.equal(malformedOccurrence.normalizedFiled, "2019-10-29");
  assert.equal(malformedOccurrence.filed, "29/10/2019");
  assert.equal(
    issueById("normalized-duplicate-date-6").classification,
    "informational-notice",
  );
  assert.equal(
    analysis.issues.some((issue) => issue.id === "invalid-date-6"),
    false,
  );
});

test("normalizes mixed financial units to whole INR without changing source values", () => {
  const mixedUnits = issueById("mixed-financial-units");
  assert.deepEqual(mixedUnits.evidence.units, ["crores", "lakhs", "rupees"]);
  assert.match(mixedUnits.treatment, /original amount and unit unchanged/i);

  const expected = [
    ["2016-17", 1_840_000, -310_000],
    ["2017-18", 9_640_000, 410_000],
    ["2018-19", 21_470_000, 1_820_000],
    ["2019-20", 19_830_000, -2_260_000],
    ["2020-21", null, null],
    ["2021-22", 41_290_000, 2_980_000],
    ["2022-23", 63_800_000, 5_400_000],
    ["2023-24", 891_000, 77_000],
    ["2024-25", 112_460_000, 10_230_000],
  ];

  assert.deepEqual(
    analysis.financialYearSummaries.map((summary) => [
      summary.financialYear,
      summary.revenueINR,
      summary.profitINR,
    ]),
    expected,
  );
  assert.equal(rawDataset.filings[17].revenue, 8.91);
  assert.equal(rawDataset.filings[17].unit, "lakhs");
});

test("keeps the FY 2020-21 gap unavailable and avoids growth across it", () => {
  const gap = summaryFor("2020-21");
  const followingYear = summaryFor("2021-22");

  assert.equal(gap.revenueINR, null);
  assert.equal(gap.profitINR, null);
  assert.equal(gap.comparisonStatus, "missing");
  assert.equal(followingYear.revenueGrowthPercent, null);
  assert.equal(followingYear.profitChangePercent, null);
  assert.match(
    issueById("missing-period-2020-21").treatment,
    /never represent.*zero/i,
  );
  assert.ok(
    analysis.timeline.some(
      (event) =>
        event.financialYear === "2020-21" &&
        /unavailable.*not represented as zero/i.test(event.description),
    ),
  );
});

test("uses the source-marked FY 2021-22 revision and keeps its comparison provisional", () => {
  const revised = summaryFor("2021-22");
  const issue = issueById("provisional-revision-2021-22");

  assert.equal(revised.revenueINR, 41_290_000);
  assert.equal(revised.profitINR, 2_980_000);
  assert.deepEqual(revised.revenueSourceFilingIds, ["S1171"]);
  assert.equal(revised.comparisonStatus, "provisional");
  assert.deepEqual(issue.sourceFilingIds, ["S1166", "S1171"]);
  assert.match(issue.description, /402\.9 lakhs to 412\.9 lakhs/i);
  assert.match(issue.description, /31\.5 lakhs to 29\.8 lakhs/i);
  assert.equal(rawDataset.filings[12].revenue, 402.9);
  assert.equal(rawDataset.filings[13].revenue, 412.9);
});

test("shows the possible FY 2023-24 crore interpretation without applying it", () => {
  const reported = summaryFor("2023-24");
  const issue = issueById("possible-revenue-unit-mismatch-2023-24");

  assert.equal(reported.revenueINR, 891_000);
  assert.equal(reported.alternativeRevenueINR, 89_100_000);
  assert.equal(issue.evidence.reportedRevenueINR, 891_000);
  assert.equal(issue.evidence.assumedRevenueINR, 89_100_000);
  assert.match(issue.treatment, /unverified assumption/i);
  assert.equal(issue.requiresHumanReview, true);
});

test("calculates growth only for adjacent years and handles negative profit", () => {
  const fy2017 = summaryFor("2017-18");
  const fy2018 = summaryFor("2018-19");
  const fy2019 = summaryFor("2019-20");
  const fy2023 = summaryFor("2023-24");
  const fy2024 = summaryFor("2024-25");

  assert.equal(
    fy2017.revenueGrowthPercent,
    ((9_640_000 - 1_840_000) / 1_840_000) * 100,
  );
  assert.equal(
    fy2018.revenueGrowthPercent,
    ((21_470_000 - 9_640_000) / 9_640_000) * 100,
  );
  assert.equal(fy2019.profitINR, -2_260_000);
  assert.equal(
    fy2019.profitChangePercent,
    ((-2_260_000 - 1_820_000) / 1_820_000) * 100,
  );
  assert.equal(
    fy2023.revenueGrowthPercent,
    ((891_000 - 63_800_000) / 63_800_000) * 100,
  );
  assert.equal(
    fy2024.revenueGrowthPercent,
    ((112_460_000 - 891_000) / 891_000) * 100,
  );
  assert.ok(analysis.issues.some((issue) =>
    issue.id === "unusual-revenue-change-2023-24",
  ));
  assert.ok(analysis.issues.some((issue) =>
    issue.id === "unusual-revenue-change-2024-25",
  ));
});

test("describes return coverage and the loan chronology without overclaiming", () => {
  const coverage = issueById("annual-return-coverage");
  assert.deepEqual(coverage.evidence.yearsNotPresentInThisData, [
    "2018-19",
    "2019-20",
    "2020-21",
    "2021-22",
    "2023-24",
    "2024-25",
  ]);
  assert.match(coverage.treatment, /not in this data/i);

  const loanIssue = analysis.issues.find((issue) =>
    issue.id.startsWith("loan-date-order-"),
  );
  assert.ok(loanIssue);
  assert.match(loanIssue.treatment, /do not guess/i);
  assert.ok(
    analysis.timeline.some((event) =>
      /loan status is unconfirmed/i.test(event.description),
    ),
  );
});

test("notes possible FY 2019-20 lateness without asserting it", () => {
  const issue = issueById("possible-filing-delay-9");
  assert.equal(issue.evidence.filed, "2021-01-12");
  assert.match(issue.treatment, /do not label the filing late/i);
  assert.match(issue.treatment, /COVID-era extensions/i);
});

test("flags missing required fields and conflicting company metadata", () => {
  const missingFiled = analyzeFilings({
    company: rawDataset.company,
    filings: [{ ...rawDataset.filings[1], filed: null }],
  });
  const missingFiledIssue = missingFiled.issues.find(
    (issue) => issue.id === "invalid-record-0",
  );
  assert.ok(missingFiledIssue);
  assert.match(missingFiledIssue.description, /filed: missing or blank/i);

  const conflicting = analyzeFilings({
    ...rawDataset,
    filings: rawDataset.filings.map((filing, index) =>
      index === 1
        ? { ...filing, company_name: "Different Synthetic Company" }
        : filing,
    ),
  });
  assert.ok(
    conflicting.issues.some(
      (issue) => issue.id === "conflicting-company-name",
    ),
  );
});

test("keeps missing values null and skips growth from a zero revenue baseline", () => {
  const result = analyzeFilings({
    company: "Small Synthetic Example",
    filings: [
      {
        id: "A1",
        form: "Accounts",
        filed: "2022-10-01",
        financial_year: "2021-22",
        unit: "lakhs",
        revenue: 0,
        profit: 1,
      },
      {
        id: "A2",
        form: "Accounts",
        filed: "2023-10-01",
        financial_year: "2022-23",
        unit: "lakhs",
        profit: 2,
      },
    ],
  });
  const [zeroBaseline, missingRevenue] = result.financialYearSummaries;

  assert.equal(zeroBaseline.revenueINR, 0);
  assert.equal(missingRevenue.revenueINR, null);
  assert.equal(missingRevenue.revenueGrowthPercent, null);
  assert.ok(
    result.issues.some(
      (issue) => issue.id === "missing-financial-values-1",
    ),
  );
});

test("validates uploads, handles empty datasets, and round-trips the download", () => {
  assert.throws(() => parseDatasetEnvelope({ company: "Missing filings" }));

  const empty = analyzeFilings({
    note: "Synthetic empty sample",
    company: "Empty Example",
    filings: [],
  });
  assert.equal(empty.filings.length, 0);
  assert.ok(empty.issues.some((issue) => issue.id === "empty-filings"));

  const downloaded = JSON.parse(serializeOriginalFilings(rawDataset));
  assert.equal(downloaded.filings.length, rawDataset.filings.length);
  assert.deepEqual(downloaded, rawDataset);
});
