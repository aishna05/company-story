import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { calculateFinancialYears } from "../src/domain/calculations.ts";
import { companyDatasetSchema } from "../src/data/schema.ts";
import { normalizeFinancialStatements } from "../src/domain/normalizeFinancials.ts";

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
];

function makeFiling({
  id,
  financialYear,
  filingNature = "original",
  form = "AOC-4",
  filingNumber = id,
  dataCompleteness = "complete",
  supersedesRecordId,
}) {
  const filing = {
    id,
    form,
    filingNumber,
    filingDate: "2025-01-01",
    filingNature,
    summary: "Synthetic unit-test filing.",
    financials: { dataCompleteness },
  };
  if (financialYear !== undefined) filing.financialYear = financialYear;
  if (supersedesRecordId !== undefined) {
    filing.supersedesRecordId = supersedesRecordId;
  }
  return filing;
}

function makeStatement(id, financialYear, values = {}, filingNature = "original") {
  const amounts = Object.fromEntries(
    financialMetricKeys.map((key) => [key, null]),
  );
  Object.assign(amounts, values);
  return {
    sourceFilingId: id,
    financialYear,
    filingNature,
    currency: "INR",
    amounts,
  };
}

function makeSelection(financialYear, sourceFilingId) {
  return {
    financialYear,
    sourceFilingId,
    selectionReason: "Unit-test selected filing.",
  };
}

function calculate(financialYears, filings, statements, selections) {
  return calculateFinancialYears({
    financialYears,
    financialComparisonSources: selections,
    filings,
    normalizedStatements: statements,
  });
}

test("calculates revenue growth, profit change, margin, assets, liabilities, and sources", () => {
  const firstYear = "FY 2022-23";
  const secondYear = "FY 2023-24";
  const firstId = "filing-first";
  const secondId = "filing-second";
  const result = calculate(
    [firstYear, secondYear],
    [
      makeFiling({ id: firstId, financialYear: firstYear }),
      makeFiling({ id: secondId, financialYear: secondYear }),
    ],
    [
      makeStatement(firstId, firstYear, {
        revenueINR: 10000000,
        netProfitINR: 2000000,
        totalAssetsINR: 20000000,
        totalLiabilitiesINR: 5000000,
      }),
      makeStatement(secondId, secondYear, {
        revenueINR: 15000000,
        netProfitINR: 3000000,
        totalAssetsINR: 25000000,
        totalLiabilitiesINR: 7000000,
      }),
    ],
    [
      makeSelection(firstYear, firstId),
      makeSelection(secondYear, secondId),
    ],
  );
  const [first, second] = result.financialYearSummaries;

  assert.equal(first.revenueGrowthPercent.value, null);
  assert.equal(second.revenueINR.value, 15000000);
  assert.equal(second.revenueGrowthPercent.value, 50);
  assert.equal(second.profitChangePercent.value, 50);
  assert.equal(second.profitMarginPercent.value, 20);
  assert.equal(second.totalAssetsINR.value, 25000000);
  assert.equal(second.totalLiabilitiesINR.value, 7000000);
  assert.deepEqual(second.revenueINR.sourceFilingIds, [secondId]);
  assert.deepEqual(second.revenueGrowthPercent.sourceFilingIds, [
    firstId,
    secondId,
  ]);
});

test("preserves a loss and only calculates profit change from a positive baseline", () => {
  const years = ["FY 2022-23", "FY 2023-24", "FY 2024-25"];
  const ids = ["profit-positive", "profit-loss", "profit-recovery"];
  const result = calculate(
    years,
    years.map((financialYear, index) =>
      makeFiling({ id: ids[index], financialYear }),
    ),
    [
      makeStatement(ids[0], years[0], {
        revenueINR: 10000000,
        netProfitINR: 1000000,
      }),
      makeStatement(ids[1], years[1], {
        revenueINR: 5000000,
        netProfitINR: -500000,
      }),
      makeStatement(ids[2], years[2], {
        revenueINR: 6000000,
        netProfitINR: -200000,
      }),
    ],
    years.map((year, index) => makeSelection(year, ids[index])),
  );
  const [, lossYear, followingLossYear] = result.financialYearSummaries;

  assert.equal(lossYear.netProfitINR.value, -500000);
  assert.equal(lossYear.profitMarginPercent.value, -10);
  assert.equal(lossYear.profitChangePercent.value, -150);
  assert.deepEqual(lossYear.profitChangePercent.sourceFilingIds, [
    ids[0],
    ids[1],
  ]);
  assert.equal(followingLossYear.profitChangePercent.value, null);
  assert.equal(
    followingLossYear.profitChangePercent.unavailableReason,
    "non_positive_baseline",
  );
});

test("keeps missing revenue null and does not calculate growth or margin from it", () => {
  const years = ["FY 2022-23", "FY 2023-24"];
  const ids = ["revenue-known", "revenue-missing"];
  const result = calculate(
    years,
    years.map((financialYear, index) =>
      makeFiling({ id: ids[index], financialYear }),
    ),
    [
      makeStatement(ids[0], years[0], {
        revenueINR: 10000000,
        netProfitINR: 1000000,
      }),
      makeStatement(ids[1], years[1], {
        revenueINR: null,
        netProfitINR: 2000000,
      }),
    ],
    years.map((year, index) => makeSelection(year, ids[index])),
  );
  const missingYear = result.financialYearSummaries[1];

  assert.equal(missingYear.revenueINR.value, null);
  assert.equal(missingYear.revenueINR.unavailableReason, "missing_value");
  assert.equal(missingYear.revenueGrowthPercent.value, null);
  assert.equal(missingYear.profitMarginPercent.value, null);
  assert.deepEqual(missingYear.revenueINR.sourceFilingIds, [ids[1]]);
});

test("does not calculate revenue growth from a zero previous-year revenue", () => {
  const years = ["FY 2022-23", "FY 2023-24"];
  const ids = ["zero-revenue", "positive-revenue"];
  const result = calculate(
    years,
    years.map((financialYear, index) =>
      makeFiling({ id: ids[index], financialYear }),
    ),
    [
      makeStatement(ids[0], years[0], {
        revenueINR: 0,
        netProfitINR: 0,
      }),
      makeStatement(ids[1], years[1], {
        revenueINR: 5000000,
        netProfitINR: 500000,
      }),
    ],
    years.map((year, index) => makeSelection(year, ids[index])),
  );
  const currentYear = result.financialYearSummaries[1];

  assert.equal(currentYear.revenueGrowthPercent.value, null);
  assert.equal(
    currentYear.revenueGrowthPercent.unavailableReason,
    "zero_baseline",
  );
  assert.equal(currentYear.profitChangePercent.value, null);
  assert.equal(currentYear.profitMarginPercent.value, 10);
});

test("selects the revised filing and not its superseded original", () => {
  const year = "FY 2023-24";
  const originalId = "aoc-original";
  const revisedId = "aoc-revised";
  const result = calculate(
    [year],
    [
      makeFiling({ id: originalId, financialYear: year }),
      makeFiling({
        id: revisedId,
        financialYear: year,
        filingNature: "revised",
        supersedesRecordId: originalId,
      }),
    ],
    [
      makeStatement(originalId, year, {
        revenueINR: 580000000,
        netProfitINR: -1800000,
      }),
      makeStatement(
        revisedId,
        year,
        { revenueINR: 58000000, netProfitINR: -1800000 },
        "revised",
      ),
    ],
    [makeSelection(year, revisedId)],
  );
  const summary = result.financialYearSummaries[0];

  assert.equal(summary.selectedFilingId, revisedId);
  assert.equal(summary.selectedFilingNature, "revised");
  assert.equal(summary.revenueINR.value, 58000000);
  assert.deepEqual(summary.revenueINR.sourceFilingIds, [revisedId]);
});

test("selects one complete filing from a duplicate filing key", () => {
  const year = "FY 2021-22";
  const completeId = "aoc-complete";
  const duplicateId = "aoc-duplicate";
  const filingNumber = "SYN-DUPLICATE";
  const result = calculate(
    [year],
    [
      makeFiling({
        id: completeId,
        financialYear: year,
        filingNumber,
        dataCompleteness: "complete",
      }),
      makeFiling({
        id: duplicateId,
        financialYear: year,
        filingNumber,
        dataCompleteness: "partial",
      }),
    ],
    [
      makeStatement(completeId, year, {
        revenueINR: 24000000,
        netProfitINR: 2800000,
      }),
      makeStatement(duplicateId, year, {
        revenueINR: null,
        netProfitINR: 2800000,
      }),
    ],
    [makeSelection(year, completeId)],
  );
  const summary = result.financialYearSummaries[0];

  assert.equal(result.financialYearSummaries.length, 1);
  assert.equal(summary.revenueINR.value, 24000000);
  assert.deepEqual(summary.revenueINR.sourceFilingIds, [completeId]);
  assert.throws(
    () =>
      calculate(
        [year],
        [
          makeFiling({
            id: completeId,
            financialYear: year,
            filingNumber,
            dataCompleteness: "complete",
          }),
          makeFiling({
            id: duplicateId,
            financialYear: year,
            filingNumber,
            dataCompleteness: "partial",
          }),
        ],
        [
          makeStatement(completeId, year, {
            revenueINR: 24000000,
            netProfitINR: 2800000,
          }),
          makeStatement(duplicateId, year, {
            revenueINR: null,
            netProfitINR: 2800000,
          }),
        ],
        [makeSelection(year, duplicateId)],
      ),
    /partial duplicate/,
  );
});

test("reports filings with missing financial years", () => {
  const year = "FY 2022-23";
  const annualId = "annual-filing";
  const missingYearId = "dir12-no-year";
  const result = calculate(
    [year],
    [
      makeFiling({ id: annualId, financialYear: year }),
      makeFiling({
        id: missingYearId,
        form: "DIR-12",
        filingNumber: "SYN-DIR12",
      }),
    ],
    [
      makeStatement(annualId, year, {
        revenueINR: 41000000,
        netProfitINR: 3500000,
      }),
    ],
    [makeSelection(year, annualId)],
  );

  assert.deepEqual(result.missingFinancialYearFilingIds, [missingYearId]);
  assert.deepEqual(result.missingFinancialYears, []);
});

test("calculates the configured company dataset from its selected source filings", async () => {
  const rawDataset = JSON.parse(
    await readFile("public/data/company-filings.json", "utf8"),
  );
  const dataset = companyDatasetSchema.parse(rawDataset);
  const normalizedStatements = normalizeFinancialStatements(dataset.filings);
  const result = calculateFinancialYears({
    financialYears: dataset.datasetMetadata.financialYears,
    financialComparisonSources:
      dataset.datasetMetadata.financialComparisonSources,
    filings: dataset.filings,
    normalizedStatements,
  });
  const summaries = result.financialYearSummaries;

  assert.deepEqual(
    summaries.map(({ revenueINR, netProfitINR }) => [
      revenueINR.value,
      netProfitINR.value,
    ]),
    [
      [12000000, 1200000],
      [24000000, 2800000],
      [41000000, 3500000],
      [58000000, -1800000],
      [84000000, 7200000],
    ],
  );
  assert.equal(summaries[3].selectedFilingId, "filing-aoc4-2023-24-revised");
  assert.equal(
    summaries[3].revenueGrowthPercent.value,
    ((58000000 - 41000000) / 41000000) * 100,
  );
  assert.equal(
    summaries[3].profitChangePercent.value,
    ((-1800000 - 3500000) / 3500000) * 100,
  );
  assert.equal(summaries[4].profitChangePercent.value, null);
  assert.equal(
    summaries[4].profitChangePercent.unavailableReason,
    "non_positive_baseline",
  );
  assert.deepEqual(result.missingFinancialYearFilingIds, [
    "filing-dir12-no-year",
  ]);
});
