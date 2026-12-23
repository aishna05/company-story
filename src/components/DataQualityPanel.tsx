import { AlertCircle, Info, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type {
  DataQualityCategory,
  DataQualityIssue,
  IssueSeverity,
  RawCompanyDataset,
} from "../domain/types";
import { EmptyState } from "./EmptyState";
import { findRawFiling } from "../data/rawFiling";
import { JsonDownload } from "./JsonDownload";
import { RawFilingDetails } from "./RawFilingDetails";

interface DataQualityPanelProps {
  issues: readonly DataQualityIssue[];
  rawDataset: RawCompanyDataset;
}

const categoryLabels: Record<DataQualityCategory, string> = {
  "confirmed-data-quality-problem": "Data-quality problem",
  "unusual-financial-pattern": "Financial pattern",
  "informational-business-event": "Informational business event",
};

const severityLabels: Record<IssueSeverity, string> = {
  info: "Informational",
  review: "Review",
  error: "Error",
};

function formatJsonValue(value: unknown): string {
  if (value === undefined) return "Not provided";
  if (value === null) return "null";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(value, null, 2) ?? "Not available";
}

function IssueDetails({
  issue,
  rawDataset,
}: {
  issue: DataQualityIssue;
  rawDataset: RawCompanyDataset;
}) {
  const sourceFilingIds = [...new Set(issue.sourceFilingIds)];

  return (
    <details className="mt-4 border-t border-forest/10 pt-3">
      <summary className="w-fit cursor-pointer rounded-sm text-sm font-medium text-forest/70 outline-none hover:text-forest focus-visible:ring-2 focus-visible:ring-gold">
        Technical evidence and original source
      </summary>
      <div className="mt-3">
        <h4 className="text-xs font-semibold uppercase tracking-[0.1em] text-forest/50">
          Rule evidence
        </h4>
        <dl className="mt-2 grid gap-2 sm:grid-cols-2">
          {Object.entries(issue.evidence).map(([field, value]) => (
            <div
              key={field}
              className="min-w-0 rounded-md bg-ivory/80 px-3 py-2"
            >
              <dt className="text-xs font-medium text-forest/55">{field}</dt>
              <dd className="mt-1 break-words whitespace-pre-wrap font-mono text-xs leading-5 text-forest/80">
                {formatJsonValue(value)}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-4">
          <h4 className="text-xs font-semibold uppercase tracking-[0.1em] text-forest/50">
            Original filing records
          </h4>
          {sourceFilingIds.length > 0 ? (
            sourceFilingIds.map((filingId) => (
              <RawFilingDetails
                key={filingId}
                rawDataset={rawDataset}
                filingId={filingId}
                label="Original source record"
              />
            ))
          ) : (
            <p className="mt-2 text-sm text-forest/60">
              No source filing reference was provided for this issue.
            </p>
          )}
        </div>
      </div>
    </details>
  );
}

function IssueCard({
  issue,
  rawDataset,
}: {
  issue: DataQualityIssue;
  rawDataset: RawCompanyDataset;
}) {
  const affectedSource = findRawFiling(rawDataset, issue.affectedFilingId);
  const form =
    typeof affectedSource?.["form"] === "string"
      ? affectedSource["form"]
      : null;
  const filingNumber =
    typeof affectedSource?.["filingNumber"] === "string"
      ? affectedSource["filingNumber"]
      : null;
  const severityClass =
    issue.severity === "error"
      ? "border-rose-900/15 bg-rose-900/5 text-rose-800"
      : issue.severity === "review"
        ? "border-amber-800/20 bg-amber-700/5 text-amber-900"
        : "border-forest/10 bg-forest/5 text-forest/70";

  return (
    <article className="border-t border-forest/10 py-5 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${severityClass}`}
        >
          Severity · {severityLabels[issue.severity]}
        </span>
        <span className="text-xs font-medium text-forest/55">
          {categoryLabels[issue.category]}
        </span>
      </div>

      <h4 className="mt-3 text-base font-semibold leading-6 text-forest">
        {issue.description}
      </h4>

      <dl className="mt-3 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-xs font-medium text-forest/50">
            Affected financial year
          </dt>
          <dd className="mt-0.5 text-forest/80">
            {issue.financialYear ?? "Not specified in source"}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-medium text-forest/50">
            Affected filing
          </dt>
          <dd className="mt-0.5 min-w-0 text-forest/80">
            {form && filingNumber && (
              <span className="block text-sm">
                {form} · {filingNumber}
              </span>
            )}
            <code className="mt-0.5 block break-all font-mono text-xs">
              {issue.affectedFilingId}
            </code>
          </dd>
        </div>
      </dl>

      <div className="mt-4 rounded-lg border border-forest/8 bg-white/65 px-3.5 py-3">
        <h5 className="text-xs font-semibold uppercase tracking-[0.08em] text-forest/50">
          How it was handled
        </h5>
        <p className="mt-1.5 text-sm leading-6 text-forest/75">
          {issue.treatment}
        </p>
      </div>

      <p className="mt-3 flex items-center gap-2 text-sm text-forest/65">
        {issue.requiresHumanReview ? (
          <AlertCircle
            size={15}
            className="shrink-0 text-amber-800"
            aria-hidden="true"
          />
        ) : (
          <ShieldCheck
            size={15}
            className="shrink-0 text-forest/55"
            aria-hidden="true"
          />
        )}
        {issue.requiresHumanReview
          ? "Manual verification required"
          : "Manual verification not required"}
      </p>

      <IssueDetails issue={issue} rawDataset={rawDataset} />
    </article>
  );
}

function IssueGroup({
  title,
  description,
  issues,
  rawDataset,
  icon: Icon,
}: {
  title: string;
  description: string;
  issues: readonly DataQualityIssue[];
  rawDataset: RawCompanyDataset;
  icon: LucideIcon;
}) {
  if (issues.length === 0) return null;

  return (
    <section aria-label={title} className="mt-7 first:mt-0">
      <div className="flex items-start gap-3">
        <Icon
          size={18}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-gold"
        />
        <div>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <h3 className="font-semibold text-forest">{title}</h3>
            <span className="text-xs text-forest/45">
              {issues.length} {issues.length === 1 ? "item" : "items"}
            </span>
          </div>
          <p className="mt-1 text-sm leading-6 text-forest/55">{description}</p>
        </div>
      </div>
      <div className="mt-4 sm:pl-8">
        {issues.map((issue) => (
          <IssueCard
            key={issue.issueId}
            issue={issue}
            rawDataset={rawDataset}
          />
        ))}
      </div>
    </section>
  );
}

export function DataQualityPanel({
  issues,
  rawDataset,
}: DataQualityPanelProps) {
  const confirmedIssues = issues.filter(
    (issue) => issue.category === "confirmed-data-quality-problem",
  );
  const financialPatterns = issues.filter(
    (issue) => issue.category === "unusual-financial-pattern",
  );
  const informationalEvents = issues.filter(
    (issue) => issue.category === "informational-business-event",
  );

  return (
    <section
      aria-labelledby="data-quality-title"
      className="mt-12 rounded-2xl border border-forest/10 bg-white p-5 shadow-[0_8px_28px_rgba(23,60,50,0.035)] sm:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow">Transparent by design</p>
          <h2
            id="data-quality-title"
            className="mt-2 font-serif text-2xl text-forest sm:text-3xl"
          >
            Data quality and handling
          </h2>
          <p className="mt-2 text-sm leading-6 text-forest/60">
            Each flag is tied to its source record and explains how the
            application treated it. A review signal is not a conclusion about
            why a value changed.
          </p>
        </div>
        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-forest/10 bg-forest/5 px-3 py-1.5 text-xs font-medium text-forest/70">
          <Info size={14} aria-hidden="true" />
          {issues.length}{" "}
          {issues.length === 1 ? "finding" : "findings"}
        </span>
      </div>

      {issues.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No data-quality findings"
            description="No issues or informational events were detected in the loaded records."
            compact
          />
        </div>
      ) : (
        <div className="mt-7">
          <IssueGroup
            title="Data-quality problems"
            description="Missing, inconsistent, or invalid source data. Original records remain preserved."
            issues={confirmedIssues}
            rawDataset={rawDataset}
            icon={AlertCircle}
          />
          <IssueGroup
            title="Financial patterns for context"
            description="Unusual values or statement revisions can be valid. These are presented for review, not as confirmed errors."
            issues={financialPatterns}
            rawDataset={rawDataset}
            icon={ShieldCheck}
          />
          <IssueGroup
            title="Informational company events"
            description="Recorded leadership and capital changes are business events, not data-quality problems."
            issues={informationalEvents}
            rawDataset={rawDataset}
            icon={Info}
          />
        </div>
      )}

      <p className="mt-6 border-t border-forest/10 pt-4 text-xs leading-5 text-forest/50">
        Original JSON records are preserved. You can inspect each source above
        or download the complete original dataset.
      </p>
      <div className="mt-3 w-fit">
        <JsonDownload compact label="Download complete original dataset" />
      </div>
    </section>
  );
}
