import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { companyDatasetSchema } from "../src/data/schema.ts";
import { buildCompanyTimeline } from "../src/domain/buildCompanyTimeline.ts";
import { calculateFinancialYears } from "../src/domain/calculations.ts";
import { normalizeFinancialStatements } from "../src/domain/normalizeFinancials.ts";

const rawDataset = JSON.parse(
  await readFile("public/data/company-filings.json", "utf8"),
);
const dataset = companyDatasetSchema.parse(rawDataset);
const normalizedFinancialStatements = normalizeFinancialStatements(
  dataset.filings,
);
const financialCalculations = calculateFinancialYears({
  financialYears: dataset.datasetMetadata.financialYears,
  financialComparisonSources:
    dataset.datasetMetadata.financialComparisonSources,
  filings: dataset.filings,
  normalizedStatements: normalizedFinancialStatements,
});
const events = buildCompanyTimeline(
  dataset,
  financialCalculations.financialYearSummaries,
);

function findEvent(kind, financialYear) {
  return events.find(
    (event) =>
      event.kind === kind &&
      (financialYear === undefined || event.financialYear === financialYear),
  );
}

test("includes incorporation and commencement with honest source attribution", () => {
  const incorporation = findEvent("incorporation");
  const commencement = findEvent("commencement");

  assert.ok(incorporation);
  assert.equal(incorporation.date, "2020-09-15");
  assert.equal(incorporation.sourceReferences[0].type, "company-profile");
  assert.match(incorporation.explanation, /No incorporation filing is included/);

  assert.ok(commencement);
  assert.equal(commencement.date, "2021-02-01");
  assert.equal(commencement.sourceReferences[0].recordId, "filing-inc20a-2020");
});

test("turns director and share-capital records into dated business events", () => {
  const directorEvents = events.filter((event) => event.kind === "director-change");
  const shareEvents = events.filter((event) => event.kind === "share-capital");
  const RohanAppointment = directorEvents.find((event) =>
    event.title.includes("Rohan Deshmukh") && event.title.includes("appointed"),
  );
  const RohanResignation = directorEvents.find((event) =>
    event.title.includes("Rohan Deshmukh") && event.title.includes("resigned"),
  );

  assert.equal(directorEvents.length, 4);
  assert.equal(RohanAppointment?.date, "2022-04-04");
  assert.equal(RohanAppointment?.financialYear, null);
  assert.equal(RohanAppointment?.sourceReferences[0].recordId, "filing-dir12-no-year");
  assert.equal(RohanResignation?.date, "2023-07-14");
  assert.equal(shareEvents.length, 2);
  assert.match(shareEvents[0].explanation, /₹10 lakh to ₹15 lakh/);
  assert.match(shareEvents[1].explanation, /₹15 lakh to ₹35 lakh/);
});

test("uses selected annual statements to explain growth, loss, and recovery", () => {
  const performanceEvents = events.filter(
    (event) => event.kind === "financial-performance",
  );
  const loss = findEvent("financial-performance", "FY 2023-24");
  const recovery = findEvent("financial-performance", "FY 2024-25");

  assert.equal(performanceEvents.length, 5);
  assert.match(loss.title, /loss/i);
  assert.match(loss.explanation, /₹5.8 crore/);
  assert.match(loss.explanation, /net loss of ₹18 lakh/);
  assert.equal(
    loss.sourceReferences[0].recordId,
    "filing-aoc4-2023-24-revised",
  );
  assert.match(recovery.title, /returned to positive/i);
  assert.match(recovery.explanation, /₹72 lakh/);
  assert.match(recovery.explanation, /reported loss in FY 2023-24/);
});

test("groups annual filings by year, preserves revisions, and omits duplicate rows", () => {
  const annualEvents = events.filter((event) => event.kind === "annual-filings");
  const duplicateYear = findEvent("annual-filings", "FY 2021-22");
  const revisedYear = findEvent("annual-filings", "FY 2023-24");
  const duplicateYearSourceIds = duplicateYear.sourceReferences.map(
    (source) => source.recordId,
  );
  const revisedYearSourceIds = revisedYear.sourceReferences.map(
    (source) => source.recordId,
  );

  assert.equal(annualEvents.length, 5);
  assert.ok(duplicateYearSourceIds.includes("filing-aoc4-2021-22"));
  assert.ok(duplicateYearSourceIds.includes("filing-mgt7-2021-22"));
  assert.ok(
    !duplicateYearSourceIds.includes("filing-aoc4-2021-22-duplicate"),
  );
  assert.ok(revisedYearSourceIds.includes("filing-aoc4-2023-24-original"));
  assert.ok(revisedYearSourceIds.includes("filing-aoc4-2023-24-revised"));
  assert.match(revisedYear.explanation, /selected for the FY 2023-24 financial comparison/);
});

test("orders events chronologically and keeps every filing reference traceable", () => {
  const filingIds = new Set(dataset.filings.map((filing) => filing.id));

  assert.deepEqual(
    events.map((event) => event.date).filter(Boolean),
    events.map((event) => event.date).filter(Boolean).toSorted(),
  );
  for (const event of events) {
    assert.ok(event.sourceReferences.length > 0, `${event.id} has no source`);
    for (const source of event.sourceReferences) {
      if (source.type === "filing") assert.ok(filingIds.has(source.recordId));
    }
  }
  assert.ok(
    !events.some((event) =>
      event.sourceReferences.some(
        (source) => source.recordId === "filing-dir12-malformed-date",
      ),
    ),
  );
});

test("returns no fabricated events for empty data or an invalid incorporation date", () => {
  const emptyDataset = {
    ...dataset,
    company: { ...dataset.company, incorporationDate: "2020-99-99" },
    filings: [],
  };

  assert.deepEqual(buildCompanyTimeline(emptyDataset, []), []);
});
