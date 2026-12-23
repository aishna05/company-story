import { z } from "zod";
import type {
  AnomalyManifest,
  AnomalyManifestEntry,
  Company,
  CommencementDeclaration,
  CompanyInformationAsFiled,
  DataQualityIssueType,
  DirectorChange,
  Filing,
  FinancialStatement,
  ShareCapitalChange,
  ValidatedCompanyDataset,
} from "../domain/types";

export const financialsSchema: z.ZodType<FinancialStatement> = z
  .object({
    dataCompleteness: z.enum(["complete", "partial"]),
    currency: z.literal("INR"),
    amountUnit: z.literal("rupee"),
    revenueINR: z.number().nonnegative().nullable().optional(),
    otherIncomeINR: z.number().nonnegative().optional(),
    totalIncomeINR: z.number().nonnegative().optional(),
    operatingExpensesINR: z.number().nonnegative().optional(),
    financeCostsINR: z.number().nonnegative().optional(),
    depreciationAndAmortisationINR: z.number().nonnegative().optional(),
    incomeTaxExpenseINR: z.number().optional(),
    totalExpensesINR: z.number().nonnegative().optional(),
    profitBeforeTaxINR: z.number().optional(),
    netProfitINR: z.number().optional(),
    cashAndCashEquivalentsINR: z.number().nonnegative().optional(),
    tradeReceivablesINR: z.number().nonnegative().optional(),
    propertyPlantAndEquipmentINR: z.number().nonnegative().optional(),
    otherAssetsINR: z.number().nonnegative().optional(),
    totalAssetsINR: z.number().nonnegative().optional(),
    borrowingsINR: z.number().nonnegative().optional(),
    tradePayablesINR: z.number().nonnegative().optional(),
    otherLiabilitiesINR: z.number().nonnegative().optional(),
    totalLiabilitiesINR: z.number().nonnegative().optional(),
    shareCapitalINR: z.number().nonnegative().optional(),
    reservesAndSurplusINR: z.number().optional(),
    totalEquityINR: z.number().optional(),
    totalLiabilitiesAndEquityINR: z.number().optional(),
  })
  .passthrough()
  .superRefine((financials, context) => {
    if (financials.dataCompleteness === "partial") return;

    const requiredAmounts = [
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
    ] as const;

    for (const key of requiredAmounts) {
      if (financials[key] === undefined || financials[key] === null) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Complete financial statements require ${key}.`,
          path: [key],
        });
      }
    }

    const {
      revenueINR,
      otherIncomeINR,
      totalIncomeINR,
      operatingExpensesINR,
      financeCostsINR,
      depreciationAndAmortisationINR,
      incomeTaxExpenseINR,
      totalExpensesINR,
      profitBeforeTaxINR,
      netProfitINR,
    } = financials;
    if (
      revenueINR != null &&
      otherIncomeINR !== undefined &&
      totalIncomeINR !== undefined &&
      operatingExpensesINR !== undefined &&
      financeCostsINR !== undefined &&
      depreciationAndAmortisationINR !== undefined &&
      incomeTaxExpenseINR !== undefined &&
      totalExpensesINR !== undefined &&
      profitBeforeTaxINR !== undefined &&
      netProfitINR !== undefined
    ) {
      const preTaxExpenses =
        operatingExpensesINR +
        financeCostsINR +
        depreciationAndAmortisationINR;
      if (revenueINR + otherIncomeINR !== totalIncomeINR) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Revenue plus other income must equal total income.",
          path: ["totalIncomeINR"],
        });
      }
      if (totalIncomeINR - preTaxExpenses !== profitBeforeTaxINR) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Total income less pre-tax expenses must equal profit before tax.",
          path: ["profitBeforeTaxINR"],
        });
      }
      if (profitBeforeTaxINR - incomeTaxExpenseINR !== netProfitINR) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Profit before tax less tax expense must equal net profit.",
          path: ["netProfitINR"],
        });
      }
      if (preTaxExpenses + incomeTaxExpenseINR !== totalExpensesINR) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Expense components must equal total expenses.",
          path: ["totalExpensesINR"],
        });
      }
    }

    const {
      cashAndCashEquivalentsINR,
      tradeReceivablesINR,
      propertyPlantAndEquipmentINR,
      otherAssetsINR,
      totalAssetsINR,
      borrowingsINR,
      tradePayablesINR,
      otherLiabilitiesINR,
      totalLiabilitiesINR,
      shareCapitalINR,
      reservesAndSurplusINR,
      totalEquityINR,
      totalLiabilitiesAndEquityINR,
    } = financials;
    if (
      cashAndCashEquivalentsINR !== undefined &&
      tradeReceivablesINR !== undefined &&
      propertyPlantAndEquipmentINR !== undefined &&
      otherAssetsINR !== undefined &&
      totalAssetsINR !== undefined &&
      cashAndCashEquivalentsINR +
        tradeReceivablesINR +
        propertyPlantAndEquipmentINR +
        otherAssetsINR !==
        totalAssetsINR
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Asset components must equal total assets.",
        path: ["totalAssetsINR"],
      });
    }
    if (
      borrowingsINR !== undefined &&
      tradePayablesINR !== undefined &&
      otherLiabilitiesINR !== undefined &&
      totalLiabilitiesINR !== undefined &&
      borrowingsINR + tradePayablesINR + otherLiabilitiesINR !==
        totalLiabilitiesINR
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Liability components must equal total liabilities.",
        path: ["totalLiabilitiesINR"],
      });
    }
    if (
      shareCapitalINR !== undefined &&
      reservesAndSurplusINR !== undefined &&
      totalEquityINR !== undefined &&
      shareCapitalINR + reservesAndSurplusINR !== totalEquityINR
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Share capital plus reserves must equal total equity.",
        path: ["totalEquityINR"],
      });
    }
    if (
      totalLiabilitiesINR !== undefined &&
      totalEquityINR !== undefined &&
      totalLiabilitiesAndEquityINR !== undefined &&
      totalLiabilitiesINR + totalEquityINR !== totalLiabilitiesAndEquityINR
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Liabilities plus equity must equal total liabilities and equity.",
        path: ["totalLiabilitiesAndEquityINR"],
      });
    }
    if (
      totalAssetsINR !== undefined &&
      totalLiabilitiesAndEquityINR !== undefined &&
      totalAssetsINR !== totalLiabilitiesAndEquityINR
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Total assets must equal total liabilities and equity.",
        path: ["totalLiabilitiesAndEquityINR"],
      });
    }
  });

export const shareCapitalChangeSchema: z.ZodType<ShareCapitalChange> = z
  .object({
    currency: z.literal("INR"),
    amountUnit: z.literal("rupee"),
    previousPaidUpCapitalINR: z.number().nonnegative(),
    allotmentAmountINR: z.number().nonnegative(),
    newPaidUpCapitalINR: z.number().nonnegative(),
    allottedShares: z.number().int().nonnegative(),
    faceValuePerShareINR: z.number().nonnegative(),
    allotmentDate: z.string().min(1),
    shareClass: z.string().min(1),
  })
  .passthrough()
  .superRefine((change, context) => {
    if (
      change.previousPaidUpCapitalINR + change.allotmentAmountINR !==
      change.newPaidUpCapitalINR
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Previous capital plus allotment must equal new paid-up capital.",
        path: ["newPaidUpCapitalINR"],
      });
    }
    if (
      change.allottedShares * change.faceValuePerShareINR !==
      change.allotmentAmountINR
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Share count times face value must equal the allotment amount.",
        path: ["allotmentAmountINR"],
      });
    }
  });

export const companyInformationAsFiledSchema: z.ZodType<CompanyInformationAsFiled> =
  z
    .object({
      companyName: z.string().min(1),
      registeredOffice: z.string().min(1),
      companyType: z.string().min(1),
    })
    .passthrough();

export const directorChangeSchema: z.ZodType<DirectorChange> = z
  .object({
    action: z.enum(["appointed", "resigned", "particulars-updated"]),
    directorName: z.string().min(1),
    effectiveDate: z.string().min(1),
  })
  .passthrough();

export const commencementDeclarationSchema: z.ZodType<CommencementDeclaration> =
  z
    .object({
      commencementDate: z.string().min(1),
      boardResolutionDate: z.string().min(1).optional(),
    })
    .passthrough();

export const filingSchema: z.ZodType<Filing> = z
  .object({
    id: z.string().min(1),
    form: z.enum(["AOC-4", "MGT-7", "DIR-12", "PAS-3", "ADT-1", "INC-20A"]),
    filingNumber: z.string().min(1),
    filingDate: z.string().min(1),
    financialYear: z.string().regex(/^FY \d{4}-\d{2}$/).optional(),
    filingNature: z.enum(["event", "original", "revised"]),
    summary: z.string().min(1),
    financials: financialsSchema.optional(),
    supersedesRecordId: z.string().min(1).optional(),
    relatedRecordIds: z.array(z.string().min(1)).optional(),
    companyInformationAsFiled: companyInformationAsFiledSchema.optional(),
    directorChange: directorChangeSchema.optional(),
    commencementDeclaration: commencementDeclarationSchema.optional(),
    shareCapitalChange: shareCapitalChangeSchema.optional(),
  })
  .passthrough();

export const companySchema: z.ZodType<Company> = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    cin: z.string().regex(/^[A-Z0-9]{21}$/),
    incorporationDate: z.string().min(1),
    registeredOffice: z.string().min(1),
    companyType: z.string().min(1),
    industry: z.string().min(1),
    currentStatus: z.string().min(1),
    sourceFilingIds: z.array(z.string().min(1)).min(1),
    directors: z.array(
      z
        .object({
          name: z.string().min(1),
          status: z.enum(["current", "resigned"]),
          sourceFilingIds: z.array(z.string().min(1)).min(1),
        })
        .passthrough(),
    ),
    shareCapital: z
      .object({
        currency: z.literal("INR"),
        amountUnit: z.literal("rupee"),
        authorizedCapitalINR: z.number().nonnegative(),
        paidUpCapitalINR: z.number().nonnegative(),
        sourceFilingIds: z.array(z.string().min(1)).min(1),
      })
      .passthrough(),
  })
  .passthrough();

export const companyDatasetSchema: z.ZodType<ValidatedCompanyDataset> = z
  .object({
    datasetMetadata: z
      .object({
        datasetId: z.string().min(1),
        isSynthetic: z.literal(true),
        financialYears: z.array(z.string().min(1)).min(1),
        currency: z
          .object({
            code: z.literal("INR"),
            amountUnit: z.literal("rupee"),
          })
          .passthrough(),
        financialComparisonSources: z.array(
          z
            .object({
              financialYear: z.string().min(1),
              sourceFilingId: z.string().min(1),
              selectionReason: z.string().min(1),
            })
            .passthrough(),
        ),
      })
      .passthrough(),
    datasetNotice: z.string().min(1),
    company: companySchema,
    filings: z.array(filingSchema),
  })
  .passthrough()
  .superRefine((dataset, context) => {
    const ids = new Set(dataset.filings.map((filing) => filing.id));
    if (ids.size !== dataset.filings.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Filing record IDs must be unique.",
        path: ["filings"],
      });
    }

    const references = [
      ...dataset.company.sourceFilingIds,
      ...dataset.company.directors.flatMap((director) => director.sourceFilingIds),
      ...dataset.company.shareCapital.sourceFilingIds,
      ...dataset.datasetMetadata.financialComparisonSources.map(
        (source) => source.sourceFilingId,
      ),
      ...dataset.filings.flatMap((filing) => [
        ...(filing.relatedRecordIds ?? []),
        ...(filing.supersedesRecordId ? [filing.supersedesRecordId] : []),
      ]),
    ];
    for (const id of references) {
      if (!ids.has(id)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Record reference ${id} does not match a filing ID.`,
          path: ["filings"],
        });
      }
    }
  });

export const anomalyManifestEntrySchema: z.ZodType<AnomalyManifestEntry> = z
  .object({
    anomalyId: z.string().min(1),
    affectedFilingId: z.string().min(1),
    relatedFilingIds: z.array(z.string().min(1)).optional(),
    anomalyType: z.enum([
      "duplicate_filing",
      "missing_required_field",
      "missing_financial_year",
      "missing_financial_value",
      "revised_filing",
      "invalid_filing_date",
      "negative_net_profit",
      "unusually_large_revenue_increase",
      "conflicting_company_information",
      "director_change_business_event",
      "share_capital_change_business_event",
    ]) satisfies z.ZodType<DataQualityIssueType>,
    description: z.string().min(1),
    expectedDetection: z.string().min(1),
    expectedHandling: z.string().min(1),
    severity: z.enum(["info", "review", "error"]),
  })
  .passthrough();

export const anomalyManifestSchema: z.ZodType<AnomalyManifest> = z
  .object({
    manifestMetadata: z
      .object({
        datasetId: z.string().min(1),
        isSynthetic: z.literal(true),
      })
      .passthrough(),
    anomalies: z.array(anomalyManifestEntrySchema),
  })
  .passthrough();
