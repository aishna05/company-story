import type {
  Filing,
  FinancialMetric,
  NormalizedFinancialStatement,
} from "./types";

export function normalizeFinancialStatements(
  filings: readonly Filing[],
): NormalizedFinancialStatement[] {
  return filings.flatMap((filing) => {
    if (!filing.financials) return [];

    const financials = filing.financials;
    const amounts: Record<FinancialMetric, number | null> = {
      revenueINR: financials.revenueINR ?? null,
      otherIncomeINR: financials.otherIncomeINR ?? null,
      totalIncomeINR: financials.totalIncomeINR ?? null,
      operatingExpensesINR: financials.operatingExpensesINR ?? null,
      financeCostsINR: financials.financeCostsINR ?? null,
      depreciationAndAmortisationINR:
        financials.depreciationAndAmortisationINR ?? null,
      incomeTaxExpenseINR: financials.incomeTaxExpenseINR ?? null,
      totalExpensesINR: financials.totalExpensesINR ?? null,
      profitBeforeTaxINR: financials.profitBeforeTaxINR ?? null,
      netProfitINR: financials.netProfitINR ?? null,
      cashAndCashEquivalentsINR:
        financials.cashAndCashEquivalentsINR ?? null,
      tradeReceivablesINR: financials.tradeReceivablesINR ?? null,
      propertyPlantAndEquipmentINR:
        financials.propertyPlantAndEquipmentINR ?? null,
      otherAssetsINR: financials.otherAssetsINR ?? null,
      totalAssetsINR: financials.totalAssetsINR ?? null,
      borrowingsINR: financials.borrowingsINR ?? null,
      tradePayablesINR: financials.tradePayablesINR ?? null,
      otherLiabilitiesINR: financials.otherLiabilitiesINR ?? null,
      totalLiabilitiesINR: financials.totalLiabilitiesINR ?? null,
      shareCapitalINR: financials.shareCapitalINR ?? null,
      reservesAndSurplusINR: financials.reservesAndSurplusINR ?? null,
      totalEquityINR: financials.totalEquityINR ?? null,
      totalLiabilitiesAndEquityINR:
        financials.totalLiabilitiesAndEquityINR ?? null,
    };

    return [
      {
        sourceFilingId: filing.id,
        financialYear: filing.financialYear ?? null,
        filingNature: filing.filingNature,
        currency: financials.currency,
        amounts,
      },
    ];
  });
}
