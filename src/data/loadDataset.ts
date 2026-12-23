import { buildCompanyStory } from "../domain/buildCompanyStory";
import type { CompanyStory, RawCompanyDataset } from "../domain/types";
import {
  anomalyManifestSchema,
  companyDatasetSchema,
} from "./schema";

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load ${url} (HTTP ${response.status}).`);
  }
  return response.json();
}

function isRawJsonObject(value: unknown): value is RawCompanyDataset {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function loadCompanyData(): Promise<CompanyStory> {
  const dataBaseUrl = `${import.meta.env.BASE_URL}data/`;
  const [rawDataset, rawManifest] = await Promise.all([
    fetchJson(`${dataBaseUrl}company-filings.json`),
    fetchJson(`${dataBaseUrl}anomaly-manifest.json`),
  ]);
  if (!isRawJsonObject(rawDataset) || !isRawJsonObject(rawManifest)) {
    throw new Error("Company data and anomaly manifest must be JSON objects.");
  }

  const datasetResult = companyDatasetSchema.safeParse(rawDataset);
  const manifestResult = anomalyManifestSchema.safeParse(rawManifest);

  if (!datasetResult.success || !manifestResult.success) {
    const errors = [
      !datasetResult.success
        ? `Company dataset: ${datasetResult.error.message}`
        : null,
      !manifestResult.success
        ? `Anomaly manifest: ${manifestResult.error.message}`
        : null,
    ].filter((error): error is string => error !== null);
    throw new Error(errors.join("\n"));
  }

  if (
    datasetResult.data.datasetMetadata.datasetId !==
    manifestResult.data.manifestMetadata.datasetId
  ) {
    throw new Error("Company dataset and anomaly manifest IDs do not match.");
  }

  const filingIds = new Set(datasetResult.data.filings.map((filing) => filing.id));
  const unresolvedReferences = manifestResult.data.anomalies.flatMap((anomaly) =>
    [anomaly.affectedFilingId, ...(anomaly.relatedFilingIds ?? [])]
      .filter((recordId) => !filingIds.has(recordId))
      .map((recordId) => `${anomaly.anomalyId} → ${recordId}`),
  );
  if (unresolvedReferences.length > 0) {
    throw new Error(
      `Anomaly manifest references unknown filing records: ${unresolvedReferences.join(", ")}`,
    );
  }

  return buildCompanyStory({
    rawDataset,
    rawManifest,
    dataset: datasetResult.data,
  });
}
