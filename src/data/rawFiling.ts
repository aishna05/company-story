import type { RawCompanyDataset, RawJsonObject } from "../domain/types";

function isRecord(value: unknown): value is RawJsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function findRawFiling(
  rawDataset: RawCompanyDataset,
  filingId: string,
): RawJsonObject | undefined {
  const rawFilings = rawDataset["filings"];
  if (!Array.isArray(rawFilings)) return undefined;
  return rawFilings.find(
    (filing): filing is RawJsonObject =>
      isRecord(filing) && filing["id"] === filingId,
  );
}
