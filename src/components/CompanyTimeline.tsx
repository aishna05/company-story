import {
  Building2,
  BriefcaseBusiness,
  Coins,
  FileCheck2,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type {
  CompanyTimelineEvent,
  CompanyTimelineEventKind,
} from "../domain/types";
import { formatDisplayDate } from "../utils/formatters";
import { EmptyState } from "./EmptyState";

interface CompanyTimelineProps {
  events: readonly CompanyTimelineEvent[];
}

const eventIcons: Record<CompanyTimelineEventKind, LucideIcon> = {
  incorporation: Building2,
  commencement: BriefcaseBusiness,
  "director-change": UsersRound,
  "share-capital": Coins,
  "financial-performance": TrendingUp,
  "annual-filings": FileCheck2,
};

function dateLabel(event: CompanyTimelineEvent): string {
  if (event.kind === "annual-filings") {
    return event.financialYear ?? "Financial year unavailable";
  }
  if (event.kind === "financial-performance") {
    const reportDate = event.date
      ? `Statement filed ${formatDisplayDate(event.date)}`
      : "Statement filing date unavailable";
    return `${event.financialYear ?? "Financial year unavailable"} · ${reportDate}`;
  }

  const date = event.date
    ? formatDisplayDate(event.date)
    : "Event date unavailable";
  return event.financialYear ? `${date} · ${event.financialYear}` : date;
}

function toneClasses(event: CompanyTimelineEvent): string {
  if (event.tone === "negative") {
    return "border-rose-900/15 bg-rose-900/5 text-rose-800";
  }
  if (event.tone === "positive") {
    return "border-gold/25 bg-gold/10 text-gold";
  }
  return "border-forest/10 bg-white text-forest";
}

function EventSources({
  sources,
}: {
  sources: CompanyTimelineEvent["sourceReferences"];
}) {
  return (
    <div className="mt-4">
      <h4 className="text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-forest/45">
        Source reference{sources.length === 1 ? "" : "s"}
      </h4>
      <ul className="mt-1.5 flex flex-col gap-1.5">
        {sources.map((source) => (
          <li
            key={`${source.type}-${source.recordId}`}
            className="min-w-0 border-l-2 border-forest/10 pl-2.5 text-xs leading-5"
          >
            <span className="font-medium text-forest/75">{source.label}</span>
            {source.filingDate && (
              <span className="ml-1.5 text-forest/45">
                · Filed{" "}
                <time dateTime={source.filingDate}>
                  {formatDisplayDate(source.filingDate)}
                </time>
              </span>
            )}
            <p className="break-all font-mono text-xs text-forest/55">
              {source.filingNumber && `${source.filingNumber} · `}
              {source.recordId}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function CompanyTimeline({ events }: CompanyTimelineProps) {
  return (
    <section
      aria-labelledby="company-timeline-title"
      className="mt-12"
    >
      <div className="max-w-2xl">
        <p className="eyebrow">The company story</p>
        <h2
          id="company-timeline-title"
          className="mt-2 font-serif text-2xl text-forest sm:text-3xl"
        >
          Company timeline
        </h2>
        <p className="mt-2 text-sm leading-6 text-forest/60">
          A chronological account of reported financial results, leadership
          changes, capital events, and annual filings.
        </p>
      </div>

      {events.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No timeline events available"
            description="The validated records do not contain dated company events or annual financial results."
            compact
          />
        </div>
      ) : (
        <ol
          aria-label="Company events in chronological order"
          className="relative ml-3 mt-8 border-l border-forest/15"
        >
          {events.map((event) => {
            const Icon = eventIcons[event.kind];
            const eventTitleId = `timeline-title-${event.id}`;
            return (
              <li
                key={event.id}
                className="relative pb-6 pl-7 last:pb-0 sm:pb-8 sm:pl-10"
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-[13px] top-0 grid size-6 place-items-center rounded-full border ${toneClasses(event)}`}
                >
                  <Icon size={13} strokeWidth={1.8} />
                </span>
                <article
                  aria-labelledby={eventTitleId}
                  className="min-w-0 pb-1"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.1em] text-forest/50">
                    {dateLabel(event)}
                  </p>
                  <h3
                    id={eventTitleId}
                    className="mt-1.5 text-base font-semibold leading-6 text-forest sm:text-lg"
                  >
                    {event.title}
                  </h3>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-forest/70">
                    {event.explanation}
                  </p>
                  <EventSources sources={event.sourceReferences} />
                </article>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
