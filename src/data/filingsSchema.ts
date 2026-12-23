import { z } from "zod";
import type { RawFilingsDataset } from "../domain/filingsTypes.ts";

export const datasetEnvelopeSchema: z.ZodType<RawFilingsDataset> = z
  .object({
    note: z.string().optional(),
    company: z.string().optional(),
    filings: z.array(z.unknown()),
  })
  .passthrough();

export const filingRecordSchema = z
  .object({
    id: z.string().min(1).optional(),
    form: z.string().min(1).optional(),
    filed: z.string().optional(),
    financial_year: z.string().nullable().optional(),
    unit: z.string().optional(),
    revenue: z.number().finite().optional(),
    profit: z.number().finite().optional(),
  })
  .passthrough();

export function parseDatasetEnvelope(input: unknown): RawFilingsDataset {
  return datasetEnvelopeSchema.parse(input);
}
