import { parseDatasetEnvelope } from "./filingsSchema.ts";
import type { RawFilingsDataset } from "../domain/filingsTypes.ts";

export async function loadDefaultFilings(): Promise<RawFilingsDataset> {
  const url = `${import.meta.env.BASE_URL}data/filings.json`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Could not load the synthetic filings dataset (HTTP ${response.status}).`);
  }
  const input: unknown = await response.json();
  return parseDatasetEnvelope(input);
}
