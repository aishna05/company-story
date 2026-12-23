import { useEffect, useState } from "react";
import { AlertCircle, ShieldCheck } from "lucide-react";
import { analyzeFilings } from "./domain/analyzeFilings";
import type {
  FilingsAnalysis,
  RawFilingsDataset,
} from "./domain/filingsTypes";
import { loadDefaultFilings } from "./data/loadFilings";
import { DatasetControls } from "./components/DatasetControls";
import { EmptyState } from "./components/EmptyState";
import { ErrorState } from "./components/ErrorState";
import { FilingsFinancialChart } from "./components/FilingsFinancialChart";
import { FilingsIssues } from "./components/FilingsIssues";
import { FilingsRegister } from "./components/FilingsRegister";
import { FilingsTimeline } from "./components/FilingsTimeline";
import { CountUp } from "./motion/CountUp";

const bundledDatasetLabel = "bundled Tarangini synthetic dataset";

function compactRupees(value: number | null): string {
  if (value === null) return "Unavailable";
  const absolute = Math.abs(value);
  const sign = value < 0 ? "−" : "";
  const amount =
    absolute >= 10_000_000
      ? `${(absolute / 10_000_000).toFixed(2)} crore`
      : absolute >= 100_000
        ? `${(absolute / 100_000).toFixed(2)} lakh`
        : new Intl.NumberFormat("en-IN", {
            maximumFractionDigits: 0,
          }).format(absolute);
  return `${sign}₹${amount}`;
}

function uniqueFilingCount(analysis: FilingsAnalysis): number {
  return new Set(
    analysis.filings.map((filing) => filing.id ?? filing.sourceKey),
  ).size;
}

function latestFinancialSummary(analysis: FilingsAnalysis) {
  return [...analysis.financialYearSummaries]
    .reverse()
    .find(
      (summary) =>
        summary.comparisonStatus !== "missing" &&
        (summary.revenueINR !== null || summary.profitINR !== null),
    );
}

function analysisError(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "The dataset could not be analyzed.";
}

export default function App() {
  const [activeDataset, setActiveDataset] =
    useState<RawFilingsDataset | null>(null);
  const [defaultDataset, setDefaultDataset] =
    useState<RawFilingsDataset | null>(null);
  const [analysis, setAnalysis] = useState<FilingsAnalysis | null>(null);
  const [activeFileName, setActiveFileName] = useState(bundledDatasetLabel);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  function activateDataset(dataset: RawFilingsDataset, fileName: string) {
    try {
      const nextAnalysis = analyzeFilings(dataset);
      setActiveDataset(dataset);
      setAnalysis(nextAnalysis);
      setActiveFileName(fileName);
      setError(null);
    } catch (loadError) {
      setActiveDataset(null);
      setAnalysis(null);
      setError(analysisError(loadError));
    }
  }

  useEffect(() => {
    let active = true;
    loadDefaultFilings()
      .then((dataset) => {
        if (!active) return;
        setDefaultDataset(dataset);
        activateDataset(dataset, bundledDatasetLabel);
      })
      .catch((loadError: unknown) => {
        if (active) setError(analysisError(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const company = analysis?.companyName ?? "Company";
    document.title = `${company} | FileSure Company Story`;
  }, [analysis?.companyName]);

  const activeIsBundled = activeFileName === bundledDatasetLabel;
  const datasetIsSynthetic =
    activeIsBundled ||
    /synthetic|fictional|made up/i.test(analysis?.syntheticNotice ?? "");
  const latest = analysis ? latestFinancialSummary(analysis) : undefined;
  const distinctCount = analysis ? uniqueFilingCount(analysis) : 0;

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-forest/10 bg-white/80">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8 sm:py-5 lg:px-10">
          <a className="wordmark" href="/" aria-label="FileSure home">
            filesure<span>.</span>
          </a>
          <span className="hidden text-xs font-medium uppercase tracking-[0.16em] text-forest/55 sm:block">
            Company story
          </span>
        </div>
      </header>

      <main className="story-content mx-auto max-w-7xl px-5 pb-20 pt-8 sm:px-8 sm:pt-12 lg:px-10 lg:pt-14">
        {analysis ? (
          <>
            <section aria-labelledby="company-name" className="story-hero">
              <p className="eyebrow">
                {datasetIsSynthetic
                  ? "Synthetic filing dossier"
                  : "Uploaded filing dossier"}
              </p>
              <div className="mt-3 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-4xl">
                  <h1
                    id="company-name"
                    className="font-sans text-4xl font-semibold leading-[1.08] tracking-tight text-forest sm:text-5xl lg:text-6xl"
                  >
                    {analysis.companyName ?? "Company name not supplied"}
                  </h1>
                  <p className="mt-3 max-w-2xl text-sm leading-6 text-forest/65 sm:text-base">
                    A company story built from the records available in this
                    dataset—not a verification of official company status.
                  </p>
                </div>
                <div className="flex w-fit items-center gap-2 rounded-full border border-gold/25 bg-gold/5 px-3 py-1.5 text-xs font-semibold text-forest/75">
                  <ShieldCheck size={15} aria-hidden="true" className="text-gold" />
                  {datasetIsSynthetic ? "Synthetic example" : "Uploaded data"}
                </div>
              </div>
              <dl className="mt-6 grid gap-4 border-t border-forest/10 pt-4 sm:grid-cols-3">
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-forest/45">
                    CIN
                  </dt>
                  <dd className="mt-1 text-sm text-forest/70">Not supplied</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-forest/45">
                    Company status
                  </dt>
                  <dd className="mt-1 text-sm text-forest/70">Not supplied</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.1em] text-forest/45">
                    Registered office
                  </dt>
                  <dd className="mt-1 text-sm text-forest/70">Not supplied</dd>
                </div>
              </dl>
            </section>

            <aside className="mt-5 flex items-start gap-3 rounded-xl border border-gold/25 bg-gold/5 px-4 py-3.5 text-sm leading-6 text-forest/75">
              <ShieldCheck
                size={18}
                className="mt-0.5 shrink-0 text-gold"
                aria-hidden="true"
              />
              <p>
                <strong className="font-semibold text-forest">
                  {datasetIsSynthetic ? "Synthetic data." : "Uploaded dataset."}
                </strong>{" "}
                {analysis.syntheticNotice ??
                  (datasetIsSynthetic
                    ? "All company information and figures in the bundled dataset are fictional."
                    : "The origin and synthetic status of this upload are not verified.")}
              </p>
            </aside>

            <section
              aria-labelledby="summary-title"
              className="story-summary mt-9 sm:mt-11"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">At a glance</p>
                  <h2
                    id="summary-title"
                    className="mt-2 font-sans text-2xl font-semibold text-forest sm:text-3xl"
                  >
                    Financial summary
                  </h2>
                </div>
                {latest && (
                  <p className="text-sm font-medium text-forest/55">
                    Latest available period · FY {latest.financialYear}
                  </p>
                )}
              </div>
              <dl className="mt-5 grid border-y border-forest/15 sm:grid-cols-3">
                <div className="py-5 sm:pr-6 sm:py-6">
                  <dt className="text-sm font-medium text-forest/60">
                    Revenue
                  </dt>
                  <dd className="mt-2 font-sans text-3xl font-semibold tracking-tight text-forest sm:text-4xl">
                    <CountUp text={compactRupees(latest?.revenueINR ?? null)} />
                  </dd>
                  <dd className="mt-2 text-xs leading-5 text-forest/45">
                    Normalized to INR
                    {latest?.revenueSourceFilingIds.length
                      ? ` · ${latest.revenueSourceFilingIds.join(", ")}`
                      : ""}
                  </dd>
                </div>
                <div className="border-t border-forest/10 py-5 sm:border-l sm:border-t-0 sm:px-6 sm:py-6">
                  <dt className="flex items-center gap-2 text-sm font-medium text-forest/60">
                    {latest?.profitINR !== null &&
                    latest?.profitINR !== undefined &&
                    latest.profitINR < 0 ? (
                      <AlertCircle
                        size={15}
                        aria-hidden="true"
                        className="text-rose-700"
                      />
                    ) : null}
                    Net profit
                  </dt>
                  <dd
                    className={`mt-2 font-sans text-3xl font-semibold tracking-tight sm:text-4xl ${
                      latest?.profitINR !== null &&
                      latest?.profitINR !== undefined &&
                      latest.profitINR < 0
                        ? "text-rose-800"
                        : "text-forest"
                    }`}
                  >
                    <CountUp text={compactRupees(latest?.profitINR ?? null)} />
                  </dd>
                  <dd className="mt-2 text-xs leading-5 text-forest/45">
                    Normalized to INR
                    {latest?.profitSourceFilingIds.length
                      ? ` · ${latest.profitSourceFilingIds.join(", ")}`
                      : ""}
                  </dd>
                </div>
                <div className="border-t border-forest/10 py-5 sm:border-l sm:px-6 sm:py-6">
                  <dt className="text-sm font-medium text-forest/60">
                    Filing identifiers
                  </dt>
                  <dd className="mt-2 font-sans text-3xl font-semibold tracking-tight text-forest sm:text-4xl">
                    <CountUp
                      text={new Intl.NumberFormat("en-IN").format(distinctCount)}
                    />
                  </dd>
                  <dd className="mt-2 text-xs leading-5 text-forest/45">
                    Counted once · {analysis.filings.length} original rows
                  </dd>
                </div>
              </dl>
            </section>

            <FilingsFinancialChart
              summaries={analysis.financialYearSummaries}
            />
            <FilingsTimeline
              events={analysis.timeline}
              filings={analysis.filings}
            />
            <FilingsIssues analysis={analysis} />
            <FilingsRegister filings={analysis.filings} />
          </>
        ) : loading ? (
          <p className="py-8 text-base text-forest/65" role="status" aria-live="polite">
            Loading and validating the synthetic filing dataset…
          </p>
        ) : error ? (
          <ErrorState
            title="Dataset could not be loaded"
            message="The bundled JSON could not be validated or analyzed. You can try another JSON file below."
            details={error}
          />
        ) : (
          <EmptyState
            title="No dataset loaded"
            description="Upload a JSON file with a filings array to begin."
          />
        )}

        <DatasetControls
          dataset={activeDataset}
          activeFileName={activeFileName}
          canReset={Boolean(defaultDataset) && !activeIsBundled}
          onUpload={(dataset, fileName) =>
            activateDataset(dataset, `uploaded: ${fileName}`)
          }
          onReset={() => {
            if (defaultDataset) {
              activateDataset(defaultDataset, bundledDatasetLabel);
            }
          }}
        />
      </main>
    </div>
  );
}
