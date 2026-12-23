import { useMemo, useState } from "react";
import type { FilingRecord } from "../domain/filingsTypes";
import { useSeen } from "../motion/useSeen";
import { EmptyState } from "./EmptyState";

interface FilingsRegisterProps {
  filings: readonly FilingRecord[];
}

interface FilingGroup {
  key: string;
  id: string | null;
  rows: FilingRecord[];
  primary: FilingRecord;
}

const initialResultLimit = 100;
const rawRecordCharacterLimit = 16_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function filingGroups(filings: readonly FilingRecord[]): FilingGroup[] {
  const grouped = new Map<string, FilingRecord[]>();
  for (const filing of filings) {
    const key = filing.id ?? filing.sourceKey;
    const matches = grouped.get(key);
    if (matches) matches.push(filing);
    else grouped.set(key, [filing]);
  }
  return [...grouped.entries()]
    .map(([key, rows]) => {
      const primary = rows.find((row) => row.normalizedFiled !== null) ?? rows[0];
      return { key, id: primary.id, rows, primary };
    })
    .sort((left, right) => {
      const leftDate = left.primary.normalizedFiled ?? "9999-12-31";
      const rightDate = right.primary.normalizedFiled ?? "9999-12-31";
      return (
        leftDate.localeCompare(rightDate) ||
        left.primary.sourceIndex - right.primary.sourceIndex
      );
    });
}

function displayDate(value: string | null): string {
  if (!value) return "Date not available";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function isRevised(row: FilingRecord): boolean {
  if (!isRecord(row.raw)) return false;
  const note = row.raw["note"];
  return typeof note === "string" && note.toLowerCase().includes("revised");
}

function RawOccurrences({ group }: { group: FilingGroup }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <details
      className="mt-3 border-t border-forest/10 pt-3"
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="w-fit cursor-pointer rounded-sm text-sm font-medium text-forest/70 outline-none hover:text-forest focus-visible:ring-2 focus-visible:ring-gold">
        View original source {group.rows.length > 1 ? `(${group.rows.length} occurrences)` : ""}
      </summary>
      {isOpen && <div className="mt-3 space-y-3">
        {group.rows.map((row) => {
          const serialized = JSON.stringify(row.raw, null, 2);
          const shortened = serialized.length > rawRecordCharacterLimit;
          return (
            <section key={row.sourceKey}>
              <p className="mb-1 text-xs text-forest/50">
                Raw row {row.sourceIndex + 1}
                {row.filed && ` · original date: ${row.filed}`}
              </p>
              <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-ivory p-3 font-mono text-xs leading-5 text-forest/75">
                {shortened
                  ? `${serialized.slice(0, rawRecordCharacterLimit)}\n…`
                  : serialized}
              </pre>
              {shortened && (
                <p className="mt-1 text-xs leading-5 text-forest/50">
                  Long source row shortened here. Download the complete JSON to
                  inspect it in full.
                </p>
              )}
            </section>
          );
        })}
      </div>}
    </details>
  );
}

export function FilingsRegister({ filings }: FilingsRegisterProps) {
  const { ref, seen } = useSeen<HTMLElement>();
  const [query, setQuery] = useState("");
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedForm, setSelectedForm] = useState("all");
  const [visibleCount, setVisibleCount] = useState(initialResultLimit);
  const groups = useMemo(() => filingGroups(filings), [filings]);
  const years = [...new Set(
    filings
      .map((filing) => filing.financialYear)
      .filter((year): year is string => year !== null),
  )].sort();
  const forms = [...new Set(
    filings
      .map((filing) => filing.form)
      .filter((form): form is string => form !== null),
  )].sort();
  const filtered = groups.filter((group) => {
    const text = query.trim().toLowerCase();
    const matchesText =
      !text ||
      group.rows.some((row) =>
        [row.id, row.form, row.financialYear, row.filed, row.normalizedFiled]
          .filter((value): value is string => value !== null)
          .some((value) => value.toLowerCase().includes(text)),
      );
    const matchesYear =
      selectedYear === "all" ||
      (selectedYear === "none"
        ? group.rows.some((row) => row.financialYear === null)
        : group.rows.some((row) => row.financialYear === selectedYear));
    const matchesForm =
      selectedForm === "all" ||
      group.rows.some((row) => row.form === selectedForm);
    return matchesText && matchesYear && matchesForm;
  });

  function updateFilter(update: () => void) {
    update();
    setVisibleCount(initialResultLimit);
  }

  return (
    <section
      ref={ref}
      data-seen={seen}
      aria-labelledby="filings-register-title"
      className="story-card mt-10 rounded-2xl border border-forest/10 bg-white p-5 shadow-[0_8px_28px_rgba(41,37,64,0.05)] sm:mt-12 sm:p-7"
    >
      <div className="max-w-2xl">
        <p className="eyebrow">Source register</p>
        <h2
          id="filings-register-title"
          className="mt-2 font-sans text-2xl font-semibold text-forest sm:text-3xl"
        >
          Filing register
        </h2>
        <p className="mt-2 text-sm leading-6 text-forest/60">
          Search and filter the source records. Duplicate identifiers are
          grouped and counted once; each original occurrence remains available
          below.
        </p>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_12rem_12rem]">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-forest/55">
            Search by filing name or ID
          </span>
          <input
            type="search"
            value={query}
            onChange={(event) =>
              updateFilter(() => setQuery(event.currentTarget.value))
            }
            placeholder="Search filing name or ID"
            className="mt-1.5 w-full rounded-lg border border-forest/15 bg-ivory/50 px-3 py-2.5 text-sm text-forest outline-none placeholder:text-forest/40 focus:border-gold focus:ring-2 focus:ring-gold/20"
          />
        </label>
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-forest/55">
            Financial year
          </span>
          <select
            value={selectedYear}
            onChange={(event) =>
              updateFilter(() => setSelectedYear(event.currentTarget.value))
            }
            className="mt-1.5 w-full rounded-lg border border-forest/15 bg-white px-3 py-2.5 text-sm text-forest outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
          >
            <option value="all">All years</option>
            <option value="none">No year supplied</option>
            {years.map((year) => (
              <option key={year} value={year}>
                FY {year}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-forest/55">
            Filing type
          </span>
          <select
            value={selectedForm}
            onChange={(event) =>
              updateFilter(() => setSelectedForm(event.currentTarget.value))
            }
            className="mt-1.5 w-full rounded-lg border border-forest/15 bg-white px-3 py-2.5 text-sm text-forest outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
          >
            <option value="all">All types</option>
            {forms.map((form) => (
              <option key={form} value={form}>
                {form}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="mt-4 text-xs text-forest/50">
        {filtered.length} matching unique{" "}
        {filtered.length === 1 ? "identifier" : "identifiers"} · {filings.length}{" "}
        original source rows
      </p>

      {filtered.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={filings.length === 0 ? "No filings in this dataset" : "No matching filings"}
            description={
              filings.length === 0
                ? "Upload a JSON file containing filing records to populate the register."
                : "Try a different search term or filter."
            }
            compact
          />
        </div>
      ) : (
        <div className="mt-3 divide-y divide-forest/10">
          {filtered.slice(0, visibleCount).map((group) => {
            const primary = group.primary;
            const revised = group.rows.find(isRevised);
            return (
              <article key={group.key} className="py-4 first:pt-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="break-words font-semibold text-forest">
                      {primary.form ?? "Filing type not supplied"}
                    </h3>
                    <p className="mt-1 break-all font-mono text-xs text-forest/55">
                      {group.id ?? primary.sourceKey}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-ivory px-2.5 py-1 text-forest/70">
                      {primary.financialYear
                        ? `FY ${primary.financialYear}`
                        : "Financial year not supplied"}
                    </span>
                    {revised ? (
                      <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 font-medium text-gold">
                        Revised source
                      </span>
                    ) : (
                      <span className="rounded-full border border-forest/10 px-2.5 py-1 text-forest/60">
                        Source status not supplied
                      </span>
                    )}
                    {group.rows.length > 1 && (
                      <span className="rounded-full border border-amber-800/20 bg-amber-700/5 px-2.5 py-1 text-amber-900">
                        {group.rows.length} occurrences · counted once
                      </span>
                    )}
                  </div>
                </div>
                <p className="mt-2 text-sm text-forest/65">
                  Filed{" "}
                  {displayDate(primary.normalizedFiled)}
                  {primary.filed !== primary.normalizedFiled && primary.filed && (
                    <span className="ml-1 text-xs text-forest/50">
                      (normalized for display; source date preserved)
                    </span>
                  )}
                </p>
                <RawOccurrences group={group} />
              </article>
            );
          })}
        </div>
      )}

      {visibleCount < filtered.length && (
        <button
          type="button"
          className="mt-4 rounded-lg border border-forest/15 bg-white px-4 py-2 text-sm font-medium text-forest hover:bg-forest/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
          onClick={() =>
            setVisibleCount((count) =>
              Math.min(count + initialResultLimit, filtered.length),
            )
          }
        >
          Show more filings ({filtered.length - visibleCount} remaining)
        </button>
      )}
    </section>
  );
}
