import { useState } from "react";
import { EmptyState } from "./EmptyState";
import type {
  CompanyStoryEvent,
  FilingRecord,
} from "../domain/filingsTypes";
import { useDrawnLine } from "../motion/useDrawnLine";
import { useSeen } from "../motion/useSeen";

interface FilingsTimelineProps {
  events: readonly CompanyStoryEvent[];
  filings: readonly FilingRecord[];
}

const initialEventLimit = 120;

function displayDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function TimelineItem({
  event,
  recordsByIndex,
}: {
  event: CompanyStoryEvent;
  recordsByIndex: ReadonlyMap<number, FilingRecord>;
}) {
  const { ref, seen } = useSeen<HTMLLIElement>();
  const reportsLoss = event.sourceRowIndexes.some(
    (index) => (recordsByIndex.get(index)?.profit ?? 0) < 0,
  );
  const tone =
    event.sourceRowIndexes.length === 0
      ? "gap"
      : reportsLoss
        ? "loss"
        : undefined;

  return (
    <li
      ref={ref}
      data-seen={seen}
      data-tone={tone}
      className="timeline-item relative min-w-0 pb-7 pl-7 last:pb-0 sm:pl-9"
    >
      <span
        aria-hidden="true"
        className="timeline-dot absolute -left-[5px] top-1 size-2.5 rounded-full border border-gold bg-ivory"
      />
      <article className="timeline-body min-w-0">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-forest/50">
          {event.financialYear
            ? `FY ${event.financialYear}`
            : "Company event"}
          {event.date && (
            <>
              {" · "}
              <time dateTime={event.date}>
                {displayDate(event.date)}
              </time>
            </>
          )}
        </p>
        <h3 className="mt-1.5 text-base font-semibold leading-6 text-forest sm:text-lg">
          {event.title}
        </h3>
        <p className="mt-2 max-w-3xl break-words text-sm leading-6 text-forest/70">
          {event.description}
        </p>

        {event.sourceRowIndexes.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {event.sourceRowIndexes.map((rowIndex) => {
              const record = recordsByIndex.get(rowIndex);
              return (
                <li
                  key={`${event.id}-${rowIndex}`}
                  className="rounded-full border border-forest/10 bg-white px-2.5 py-1 font-mono text-xs text-forest/70"
                >
                  {record?.id ?? record?.sourceKey ?? "Source row"}
                </li>
              );
            })}
          </ul>
        )}
      </article>
    </li>
  );
}

export function FilingsTimeline({ events, filings }: FilingsTimelineProps) {
  const { ref, seen } = useSeen<HTMLElement>();
  const lineRef = useDrawnLine<HTMLOListElement>(events.length > 0);
  const [visibleCount, setVisibleCount] = useState(initialEventLimit);
  const recordsByIndex = new Map(
    filings.map((filing) => [filing.sourceIndex, filing]),
  );
  const visibleEvents = events.slice(0, visibleCount);

  return (
    <section
      ref={ref}
      data-seen={seen}
      aria-labelledby="filings-story-title"
      className="mt-10 sm:mt-12"
    >
      <div className="max-w-2xl">
        <p className="eyebrow">The company story</p>
        <h2
          id="filings-story-title"
          className="mt-2 font-sans text-2xl font-semibold text-forest sm:text-3xl"
        >
          Year by year
        </h2>
        <p className="mt-2 text-sm leading-6 text-forest/60">
          Financial results, filing milestones, director changes, and capital
          events are shown only when supported by a source record.
        </p>
      </div>

      {events.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            title="No company story events available"
            description="The loaded dataset contains no dated events or annual financial records."
            compact
          />
        </div>
      ) : (
        <>
          <ol
            ref={lineRef}
            aria-label="Company events in chronological order"
            className="timeline-line relative ml-3 mt-7 border-l border-forest/15 sm:mt-8"
          >
            {visibleEvents.map((event) => (
              <TimelineItem
                key={event.id}
                event={event}
                recordsByIndex={recordsByIndex}
              />
            ))}
          </ol>
          {visibleCount < events.length && (
            <button
              type="button"
              className="mt-5 rounded-lg border border-forest/15 bg-white px-4 py-2 text-sm font-medium text-forest hover:bg-forest/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
              onClick={() =>
                setVisibleCount((count) =>
                  Math.min(count + initialEventLimit, events.length),
                )
              }
            >
              Show more events ({events.length - visibleCount} remaining)
            </button>
          )}
        </>
      )}
    </section>
  );
}
