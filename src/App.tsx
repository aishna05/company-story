import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { loadCompanyData } from "./data/loadDataset";
import { CompanyHeader } from "./components/CompanyHeader";
import { ErrorState } from "./components/ErrorState";
import { FinancialChart } from "./components/FinancialChart";
import { FinancialSummary } from "./components/FinancialSummary";
import { CompanyTimeline } from "./components/CompanyTimeline";
import { DataQualityPanel } from "./components/DataQualityPanel";
import { FilingRegister } from "./components/FilingRegister";
import { JsonDownload } from "./components/JsonDownload";
import type { CompanyStory } from "./domain/types";

export default function App() {
  const [data, setData] = useState<CompanyStory | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadCompanyData()
      .then((loaded) => {
        if (active) setData(loaded);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Company data could not be loaded.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <main className="min-h-screen bg-ivory px-5 py-12 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <a className="wordmark" href="/" aria-label="FileSure home">
            filesure<span>.</span>
          </a>
          <div className="mt-12">
            <ErrorState
              title="Company record unavailable"
              message="We could not load or validate this company’s filing data. Try again later, or inspect the technical details."
              details={error}
            />
          </div>
        </div>
      </main>
    );
  }

  if (!data) {
    return (
      <main
        className="min-h-screen bg-ivory px-5 py-12 sm:px-8 sm:py-20"
        role="status"
        aria-live="polite"
      >
        <div className="mx-auto max-w-7xl">
          <a className="wordmark" href="/" aria-label="FileSure home">
            filesure<span>.</span>
          </a>
          <p className="mt-12 text-base text-forest/65">
            Loading validated company records…
          </p>
        </div>
      </main>
    );
  }

  const { company, filings, datasetNotice, datasetMetadata } = data.validated;
  const financialYearSummaries = data.insights.financialYearSummaries;
  const latestSummary =
    financialYearSummaries[financialYearSummaries.length - 1] ?? null;

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-forest/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-5 lg:px-10">
          <a className="wordmark" href="/" aria-label="FileSure home">
            filesure<span>.</span>
          </a>
          <span className="hidden text-xs font-medium uppercase tracking-[0.16em] text-forest/55 md:block">
            Company intelligence
          </span>
          <JsonDownload compact label="Download source JSON" />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 pb-20 pt-9 sm:px-8 sm:pt-12 lg:px-10 lg:pt-14">
        <CompanyHeader company={company} />

        <aside className="mt-6 flex items-start gap-3 rounded-xl border border-gold/25 bg-gold/5 px-4 py-3.5 text-sm leading-6 text-forest/75">
          <ShieldCheck
            size={18}
            className="mt-0.5 shrink-0 text-gold"
            aria-hidden="true"
          />
          <p>
            <strong className="font-semibold text-forest">Synthetic example.</strong>{" "}
            {datasetNotice}
          </p>
        </aside>

        <FinancialSummary
          latestSummary={latestSummary}
          filingCount={filings.length}
          currency={datasetMetadata.currency.code}
        />
        <FinancialChart
          summaries={financialYearSummaries}
          currency={datasetMetadata.currency.code}
        />
        <CompanyTimeline events={data.insights.companyTimeline} />
        <DataQualityPanel
          issues={data.insights.dataQualityIssues}
          rawDataset={data.raw.dataset}
        />
        <FilingRegister
          filings={filings}
          financialYears={data.validated.datasetMetadata.financialYears}
          selectedSourceFilingIds={data.validated.datasetMetadata.financialComparisonSources.map(
            (source) => source.sourceFilingId,
          )}
          duplicateFilingIds={data.insights.dataQualityIssues
            .filter((issue) => issue.type === "duplicate_filing")
            .flatMap((issue) => issue.sourceFilingIds)}
          rawDataset={data.raw.dataset}
        />
      </main>
    </div>
  );
}
