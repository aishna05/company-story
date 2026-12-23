import type { RawFilingsDataset } from "../domain/filingsTypes";

export function serializeOriginalFilings(dataset: RawFilingsDataset): string {
  return JSON.stringify(dataset, null, 2);
}
