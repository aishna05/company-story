import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import type {
  Filing,
  RawCompanyDataset,
} from "../domain/types";
import { formatDisplayDate } from "../utils/formatters";
import { COMPANY_FILINGS_JSON_FILENAME } from "../data/datasetDownload";
import { EmptyState } from "./EmptyState";
import { JsonDownload } from "./JsonDownload";
import { RawFilingDetails } from "./RawFilingDetails";

interface FilingRegisterProps {
  filings: readonly Filing[];
  financialYears: readonly string[];
  selectedSourceFilingIds: readonly string[];
  duplicateFilingIds: readonly string[];
  rawDataset: RawCompanyDataset;
}

interface FilingStatus {
  label: string;
  detail: string;
  className: string;
}

const missingYearFilter = "__year_not_specified__";
const initialVisibleCount = 25;

function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.valueOf()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function getFilingStatus(
  filing: Filing,
  selectedSourceIds: ReadonlySet<string>,
  supersededIds: ReadonlySet<string>,
  duplicateIds: ReadonlySet<string>,
): FilingStatus {
  if (filing.filingNature === "event") {
    return {
      label: "Event",
      detail: "Corporate event filing",
      className: "border-forest/10 bg-forest/5 text-forest/70",
    };
  }
  if (filing.filingNature === "revised") {
    return selectedSourceIds.has(filing.id)
      ? {
          label: "Revised",
          detail: "Selected for financial comparison",
          className: "border-gold/25 bg-gold/10 text-forest",
        }
      : {
          label: "Revised",
          detail: "Revised source record",
          className: "border-gold/25 bg-gold/10 text-forest",
        };
  }
  if (supersededIds.has(filing.id)) {
    return {
      label: "Original",
      detail: "Superseded by a revised filing",
      className: "border-amber-800/20 bg-amber-700/5 text-amber-900",
    };
  }
  if (duplicateIds.has(filing.id)) {
    return {
      label: "Original",
      detail: "Duplicate filing record retained",
      className: "border-amber-800/20 bg-amber-700/5 text-amber-900",
    };
  }
  return {
    label: "Original",
    detail: selectedSourceIds.has(filing.id)
      ? "Selected for financial comparison"
      : "Original source record",
    className: selectedSourceIds.has(filing.id)
      ? "border-forest/15 bg-forest/5 text-forest"
      : "border-forest/10 bg-white text-forest/70",
  };
}

function FilingDetails({ filing, rawDataset }: {
  filing: Filing;
  rawDataset: RawCompanyDataset;
}) {
  const filingDateIsValid = isValidIsoDate(filing.filingDate);

  return (
    <details className="mt-4 border-t border-forest/10 pt-3">
      <summary className="w-fit cursor-pointer rounded-sm text-sm font-medium text-forest/70 outline-none hover:text-forest focus-visible:ring-2 focus-visible:ring-gold">
        View filing details
      </summary>
      <div className="mt-3">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-xs font-medium text-forest/50">Record ID</dt>
            <dd className="mt-0.5 break-all font-mono text-xs text-forest/80">
              {filing.id}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-forest/50">Filing number</dt>
            <dd className="mt-0.5 break-all font-mono text-xs text-forest/80">
              {filing.filingNumber}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-forest/50">Filing date</dt>
            <dd className="mt-0.5 text-sm text-forest/80">
              {filingDateIsValid ? (
                <time dateTime={filing.filingDate}>
                  {formatDisplayDate(filing.filingDate)}
                </time>
              ) : (
                <span className="text-amber-900">
                  {filing.filingDate} · invalid source date
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-forest/50">
              Financial year
            </dt>
            <dd className="mt-0.5 text-sm text-forest/80">
              {filing.financialYear ?? "Not specified in source"}
            </dd>
          </div>
          {filing.supersedesRecordId && (
            <div className="min-w-0">
              <dt className="text-xs font-medium text-forest/50">
                Supersedes record
              </dt>
              <dd className="mt-0.5 break-all font-mono text-xs text-forest/80">
                {filing.supersedesRecordId}
              </dd>
            </div>
          )}
          {filing.relatedRecordIds && filing.relatedRecordIds.length > 0 && (
            <div className="min-w-0">
              <dt className="text-xs font-medium text-forest/50">
                Related records
              </dt>
              <dd className="mt-0.5 break-all font-mono text-xs text-forest/80">
                {filing.relatedRecordIds.join(", ")}
              </dd>
            </div>
          )}
        </dl>
        <p className="mt-4 text-sm leading-6 text-forest/70">{filing.summary}</p>
        <RawFilingDetails
          rawDataset={rawDataset}
          filingId={filing.id}
          label="View original filing JSON"
        />
      </div>
    </details>
  );
}

function FilingCard({
  filing,
  rawDataset,
  selectedSourceIds,
  supersededIds,
  duplicateIds,
}: {
  filing: Filing;
  rawDataset: RawCompanyDataset;
  selectedSourceIds: ReadonlySet<string>;
  supersededIds: ReadonlySet<string>;
  duplicateIds: ReadonlySet<string>;
}) {
  const status = getFilingStatus(
    filing,
    selectedSourceIds,
    supersededIds,
    duplicateIds,
  );
  const filingDateIsValid = isValidIsoDate(filing.filingDate);

  return (
    <li className="list-none border-t border-forest/10 py-5 first:border-t-0 first:pt-0 last:pb-0">
      <article className="min-w-0">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-forest/5 px-2.5 py-1 text-xs font-semibold text-forest">
                {filing.form}
              </span>
              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-medium ${status.className}`}
              >
                {status.label}
              </span>
            </div>
            <h3 className="mt-2 text-sm font-semibold leading-6 text-forest">
              {filing.summary}
            </h3>
            <p className="mt-1 break-all font-mono text-xs text-forest/50">
              {filing.filingNumber} · {filing.id}
            </p>
            <p className="mt-1 text-xs text-forest/55">{status.detail}</p>
          </div>

          <dl className="grid grid-cols-2 gap-x-5 gap-y-2 text-sm sm:min-w-56 sm:grid-cols-1 sm:text-right">
            <div>
              <dt className="text-xs font-medium text-forest/45">
                Filing date
              </dt>
              <dd className="mt-0.5 text-forest/80">
                {filingDateIsValid ? (
                  <time dateTime={filing.filingDate}>
                    {formatDisplayDate(filing.filingDate)}
                  </time>
                ) : (
                  <span className="text-amber-900">
                    {filing.filingDate} · invalid
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-forest/45">
                Financial year
              </dt>
              <dd className="mt-0.5 text-forest/80">
                {filing.financialYear ?? "Not specified"}
              </dd>
            </div>
          </dl>
        </div>
        <FilingDetails filing={filing} rawDataset={rawDataset} />
      </article>
    </li>
  );
}

export function FilingRegister({
  filings,
  financialYears,
  selectedSourceFilingIds,
  duplicateFilingIds,
  rawDataset,
}: FilingRegisterProps) {
  const [query, setQuery] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedForm, setSelectedForm] = useState("");
  const [visibleCount, setVisibleCount] = useState(initialVisibleCount);
  const forms = useMemo(
    () => [...new Set(filings.map((filing) => filing.form))].sort(),
    [filings],
  );
  const selectedSourceIds = useMemo(
    () => new Set(selectedSourceFilingIds),
    [selectedSourceFilingIds],
  );
  const supersededIds = useMemo(
    () =>
      new Set(
        filings.flatMap((filing) =>
          filing.supersedesRecordId ? [filing.supersedesRecordId] : [],
        ),
      ),
    [filings],
  );
  const duplicateIds = useMemo(
    () => new Set(duplicateFilingIds),
    [duplicateFilingIds],
  );
  const filteredFilings = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return filings.filter((filing) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        [
          filing.form,
          filing.summary,
          filing.filingNumber,
          filing.id,
          filing.financialYear ?? "financial year not specified",
        ]
          .join(" ")
          .toLocaleLowerCase()
          .includes(normalizedQuery);
      const matchesYear =
        selectedYear === "" ||
        (selectedYear === missingYearFilter
          ? !filing.financialYear
          : filing.financialYear === selectedYear);
      const matchesForm = selectedForm === "" || filing.form === selectedForm;
      return matchesQuery && matchesYear && matchesForm;
    });
  }, [filings, query, selectedYear, selectedForm]);

  useEffect(() => {
    setVisibleCount(initialVisibleCount);
  }, [query, selectedYear, selectedForm]);

  const hasMissingYear = filings.some((filing) => !filing.financialYear);
  const visibleFilings = filteredFilings.slice(0, visibleCount);
  const filtersAreActive =
    query.trim().length > 0 || selectedYear !== "" || selectedForm !== "";
  const clearFilters = () => {
    setQuery("");
    setSelectedYear("");
    setSelectedForm("");
  };

  return (
    <section
      id="filing-register"
      aria-labelledby="filing-register-title"
      className="mt-12 rounded-2xl border border-forest/10 bg-white p-5 shadow-[0_8px_28px_rgba(23,60,50,0.035)] sm:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow">Source register · synthetic dataset</p>
          <h2
            id="filing-register-title"
            className="mt-2 font-serif text-2xl text-forest sm:text-3xl"
          >
            Filing register
          </h2>
          <p className="mt-2 text-sm leading-6 text-forest/60">
            Search every source row, including duplicate and revised records.
            No filing has been removed or silently cleaned.
          </p>
        </div>
        <span className="rounded-full border border-gold/25 bg-gold/5 px-3 py-1.5 text-xs font-medium text-forest/70">
          All records are synthetic
        </span>
      </div>

      <form
        role="search"
        className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_220px_180px_auto]"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="min-w-0 lg:col-span-1">
          <label
            htmlFor="filing-search"
            className="mb-1.5 block text-xs font-medium text-forest/65"
          >
            Search filings
          </label>
          <div className="relative">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-forest/40"
            />
            <input
              id="filing-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder="Form, filing name, number or record ID"
              className="w-full rounded-lg border border-forest/15 bg-ivory/50 py-2.5 pl-9 pr-3 text-sm text-forest outline-none placeholder:text-forest/40 focus:border-gold focus:ring-2 focus:ring-gold/20"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="filing-year"
            className="mb-1.5 block text-xs font-medium text-forest/65"
          >
            Financial year
          </label>
          <select
            id="filing-year"
            value={selectedYear}
            onChange={(event) => setSelectedYear(event.currentTarget.value)}
            className="w-full rounded-lg border border-forest/15 bg-ivory/50 px-3 py-2.5 text-sm text-forest outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All financial years</option>
            {financialYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
            {hasMissingYear && (
              <option value={missingYearFilter}>Not specified in source</option>
            )}
          </select>
        </div>

        <div>
          <label
            htmlFor="filing-form"
            className="mb-1.5 block text-xs font-medium text-forest/65"
          >
            Filing type
          </label>
          <select
            id="filing-form"
            value={selectedForm}
            onChange={(event) => setSelectedForm(event.currentTarget.value)}
            className="w-full rounded-lg border border-forest/15 bg-ivory/50 px-3 py-2.5 text-sm text-forest outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
          >
            <option value="">All filing types</option>
            {forms.map((form) => (
              <option key={form} value={form}>
                {form}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-end">
          <button
            type="button"
            onClick={clearFilters}
            disabled={!filtersAreActive}
            className="w-full rounded-lg border border-forest/15 px-3 py-2.5 text-sm font-medium text-forest/70 outline-none hover:border-forest/30 hover:text-forest focus-visible:ring-2 focus-visible:ring-gold disabled:cursor-not-allowed disabled:opacity-45 lg:w-auto"
          >
            Clear filters
          </button>
        </div>
      </form>

      <p
        className="mt-5 text-xs text-forest/50"
        aria-live="polite"
        aria-atomic="true"
      >
        Showing {visibleFilings.length} of {filteredFilings.length} matching
        filings · {filings.length} original source records
      </p>

      {filteredFilings.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No filings match these filters"
            description="Try a different filing name, record ID, year, or filing type."
            compact
          />
        </div>
      ) : (
        <ol className="mt-4">
          {visibleFilings.map((filing, index) => (
            <FilingCard
              key={`${filing.id}-${index}`}
              filing={filing}
              rawDataset={rawDataset}
              selectedSourceIds={selectedSourceIds}
              supersededIds={supersededIds}
              duplicateIds={duplicateIds}
            />
          ))}
        </ol>
      )}

      {visibleCount < filteredFilings.length && (
        <button
          type="button"
          onClick={() => setVisibleCount((count) => count + initialVisibleCount)}
          className="mt-5 rounded-lg border border-forest/15 px-4 py-2.5 text-sm font-medium text-forest outline-none hover:border-forest/30 focus-visible:ring-2 focus-visible:ring-gold"
        >
          Show more filings
        </button>
      )}

      <div className="mt-7 flex flex-col gap-4 border-t border-forest/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-forest/55">
          Downloading exports the original synthetic JSON file unchanged,
          including duplicates, missing values, and revised filings. Suggested
          filename:{" "}
          <code className="break-all font-mono text-forest/70">
            {COMPANY_FILINGS_JSON_FILENAME}
          </code>
          .
        </p>
        <JsonDownload label="Download original JSON" />
      </div>
    </section>
  );
}
