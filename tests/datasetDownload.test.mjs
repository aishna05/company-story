import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  COMPANY_FILINGS_JSON_FILENAME,
  COMPANY_FILINGS_JSON_URL,
} from "../src/data/datasetDownload.ts";
import { companyDatasetSchema } from "../src/data/schema.ts";

const originalJson = await readFile("public/data/company-filings.json", "utf8");
const downloadedDataset = JSON.parse(originalJson);
const validatedDataset = companyDatasetSchema.parse(downloadedDataset);

test("download source is the complete, valid original synthetic dataset", () => {
  assert.match(COMPANY_FILINGS_JSON_URL, /\/data\/company-filings\.json$/);
  assert.match(COMPANY_FILINGS_JSON_FILENAME, /synthetic.*\.json$/);
  assert.equal(downloadedDataset.datasetMetadata.isSynthetic, true);
  assert.equal(downloadedDataset.filings.length, 22);
  assert.equal(validatedDataset.filings.length, downloadedDataset.filings.length);
});

test("download preserves duplicate and original/revised filing records", () => {
  const duplicateRecords = downloadedDataset.filings.filter(
    (filing) => filing.filingNumber === "SYN-AOC4-2022-009",
  );
  const statementVersions = downloadedDataset.filings.filter(
    (filing) =>
      filing.financialYear === "FY 2023-24" && filing.form === "AOC-4",
  );
  const duplicatePartialRecord = duplicateRecords.find(
    (filing) => filing.financials?.revenueINR === null,
  );

  assert.equal(duplicateRecords.length, 2);
  assert.ok(duplicatePartialRecord);
  assert.deepEqual(
    statementVersions.map((filing) => filing.filingNature).toSorted(),
    ["original", "revised"],
  );
});
