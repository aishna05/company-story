import { useState } from "react";
import { AlertCircle, Info, ShieldCheck } from "lucide-react";
import type {
  DataQualityIssue,
  FilingsAnalysis,
  IssueClassification,
} from "../domain/filingsTypes";
import { CountUp } from "../motion/CountUp";
import { useSeen } from "../motion/useSeen";

interface FilingsIssuesProps {
  analysis: FilingsAnalysis;
}

const classificationLabels: Record<IssueClassification, string> = {
  "confirmed-data-quality-problem": "Data-quality problems",
  "unusual-financial-pattern": "Financial patterns to review",
  "informational-notice": "Coverage notes and business events",
};

const issueLimit = 200;
const sourceDetailLimit = 20;
const evidenceCharacterLimit = 6000;

function formatSeverity(severity: DataQualityIssue["severity"]): string {
  if (severity === "error") return "Confirmed issue";
  if (severity === "review") return "Review";
  return "Informational";
}

function safeEvidence(value: unknown): string {
  const serialized = JSON.stringify(value, null, 2) ?? "Not available";
  return serialized.length > evidenceCharacterLimit
    ? `${serialized.slice(0, evidenceCharacterLimit)}\n… Evidence shortened for display.`
    : serialized;
}

function IssueCard({
  issue,
  analysis,
}: {
  issue: DataQualityIssue;
  analysis: FilingsAnalysis;
}) {
  const { ref, seen } = useSeen<HTMLElement>();
  const [technicalOpen, setTechnicalOpen] = useState(false);
  const sourceRows = issue.affectedRowIndexes
    .map((index) => analysis.filings[index])
    .filter((row) => row !== undefined)
    .slice(0, sourceDetailLimit);
  const truncatedSources =
    issue.affectedRowIndexes.length > sourceDetailLimit;
  const severityClass =
    issue.severity === "error"
      ? "border-rose-900/15 bg-rose-900/5 text-rose-800"
      : issue.severity === "review"
        ? "border-amber-800/20 bg-amber-700/5 text-amber-900"
        : "border-forest/10 bg-forest/5 text-forest/70";

  return (
    <article
      ref={ref}
      data-seen={seen}
      className="reveal-item border-t border-forest/10 py-5 first:border-t-0 first:pt-0 last:pb-0"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${severityClass}`}
        >
          {formatSeverity(issue.severity)}
        </span>
        {issue.financialYear && (
          <span className="text-xs font-medium text-forest/55">
            FY {issue.financialYear}
          </span>
        )}
        {issue.sourceFilingIds.map((id) => (
          <code
            key={id}
            className="break-all rounded bg-ivory px-2 py-1 font-mono text-xs text-forest/65"
          >
            {id}
          </code>
        ))}
      </div>

      <h4 className="mt-3 text-base font-semibold leading-6 text-forest">
        {issue.title}
      </h4>
      <p className="mt-1.5 text-sm leading-6 text-forest/70">
        {issue.description}
      </p>

      <div className="mt-4 rounded-lg border border-forest/8 bg-white/70 px-3.5 py-3">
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
          ? "Manual verification recommended"
          : "No manual verification indicated"}
      </p>

      <details
        className="mt-3 border-t border-forest/10 pt-3"
        onToggle={(event) => setTechnicalOpen(event.currentTarget.open)}
      >
        <summary className="w-fit cursor-pointer rounded-sm text-sm font-medium text-forest/70 outline-none hover:text-forest focus-visible:ring-2 focus-visible:ring-gold">
          Technical evidence and original source
        </summary>
        {technicalOpen && <div className="mt-3">
          <h5 className="text-xs font-semibold uppercase tracking-[0.1em] text-forest/50">
            Evidence
          </h5>
          <pre className="mt-2 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-ivory p-3 font-mono text-xs leading-5 text-forest/75">
            {safeEvidence(issue.evidence)}
          </pre>
          {sourceRows.length > 0 ? (
            <div className="mt-4">
              <h5 className="text-xs font-semibold uppercase tracking-[0.1em] text-forest/50">
                Original source records
              </h5>
              <div className="mt-2 space-y-2">
                {sourceRows.map((row) => (
                  <details
                    key={row.sourceKey}
                    className="rounded-lg border border-forest/10 bg-white/70 px-3 py-2"
                  >
                    <summary className="cursor-pointer text-sm font-medium text-forest/75">
                      {row.id ?? row.sourceKey}
                      <span className="ml-2 text-xs font-normal text-forest/45">
                        source row {row.sourceIndex + 1}
                      </span>
                    </summary>
                    <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-md bg-ivory p-3 font-mono text-xs leading-5 text-forest/75">
                      {JSON.stringify(row.raw, null, 2)}
                    </pre>
                  </details>
                ))}
              </div>
              {truncatedSources && (
                <p className="mt-2 text-xs leading-5 text-forest/55">
                  Showing the first {sourceDetailLimit} records for this issue.
                  The complete records remain in the searchable filing register
                  and JSON download.
                </p>
              )}
            </div>
          ) : (
            <p className="mt-3 text-sm text-forest/55">
              No individual filing row is attached to this coverage note.
            </p>
          )}
        </div>}
      </details>
    </article>
  );
}

export function FilingsIssues({ analysis }: FilingsIssuesProps) {
  const { ref, seen } = useSeen<HTMLElement>();
  const visibleIssues = analysis.issues.slice(0, issueLimit);
  const counts = analysis.issues.reduce<Record<IssueClassification, number>>(
    (result, issue) => {
      result[issue.classification] += 1;
      return result;
    },
    {
      "confirmed-data-quality-problem": 0,
      "unusual-financial-pattern": 0,
      "informational-notice": 0,
    },
  );

  return (
    <section
      ref={ref}
      data-seen={seen}
      aria-labelledby="filings-issues-title"
      className="story-card mt-10 rounded-2xl border border-forest/10 bg-white p-5 shadow-[0_8px_28px_rgba(41,37,64,0.05)] sm:mt-12 sm:p-7"
    >
      <div className="max-w-2xl">
        <p className="eyebrow">Transparent by design</p>
        <h2
          id="filings-issues-title"
          className="mt-2 font-sans text-2xl font-semibold text-forest sm:text-3xl"
        >
          Data notes and handling
        </h2>
        <p className="mt-2 text-sm leading-6 text-forest/60">
          Source records are preserved. Review signals describe patterns, not
          causes, fraud, or non-compliance.
        </p>
      </div>

      <div className="mt-5 grid gap-2 border-y border-forest/10 py-4 sm:grid-cols-3">
        {(Object.keys(classificationLabels) as IssueClassification[]).map(
          (classification) => (
            <p
              key={classification}
              className="flex items-center justify-between gap-2 text-sm"
            >
              <span className="text-forest/65">
                {classification === "confirmed-data-quality-problem" ? (
                  <AlertCircle
                    size={14}
                    className="mr-1 inline text-amber-800"
                    aria-hidden="true"
                  />
                ) : classification === "unusual-financial-pattern" ? (
                  <ShieldCheck
                    size={14}
                    className="mr-1 inline text-gold"
                    aria-hidden="true"
                  />
                ) : (
                  <Info
                    size={14}
                    className="mr-1 inline text-forest/50"
                    aria-hidden="true"
                  />
                )}
                {classificationLabels[classification]}
              </span>
              <strong className="font-semibold text-forest">
                <CountUp text={String(counts[classification])} />
              </strong>
            </p>
          ),
        )}
      </div>

      {analysis.issues.length === 0 ? (
        <p className="mt-5 text-sm text-forest/60">
          No data-quality findings or coverage notes were detected.
        </p>
      ) : (
        <div className="mt-6 space-y-7">
          {(Object.keys(classificationLabels) as IssueClassification[]).map(
            (classification) => {
              const issues = visibleIssues.filter(
                (issue) => issue.classification === classification,
              );
              if (issues.length === 0) return null;
              return (
                <section key={classification} aria-label={classificationLabels[classification]}>
                  <h3 className="font-semibold text-forest">
                    {classificationLabels[classification]}
                  </h3>
                  <div className="mt-3">
                    {issues.map((issue) => (
                      <IssueCard
                        key={issue.id}
                        issue={issue}
                        analysis={analysis}
                      />
                    ))}
                  </div>
                </section>
              );
            },
          )}
          {analysis.issues.length > issueLimit && (
            <p className="text-sm text-forest/55">
              Showing the first {issueLimit} findings to keep large uploads
              responsive. All source records remain accessible in the register
              and download.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
