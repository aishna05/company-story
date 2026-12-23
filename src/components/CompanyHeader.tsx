import { CalendarDays, MapPin } from "lucide-react";
import type { Company } from "../domain/types";
import { formatDisplayDate } from "../utils/formatters";

interface CompanyHeaderProps {
  company: Company;
}

export function CompanyHeader({ company }: CompanyHeaderProps) {
  return (
    <section
      aria-labelledby="company-name"
      className="border-b border-forest/15 pb-8 sm:pb-10"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="eyebrow">{company.industry}</p>
            <span aria-hidden="true" className="text-forest/30">
              /
            </span>
            <span className="text-sm text-forest/60">{company.companyType}</span>
          </div>
          <h1
            id="company-name"
            className="mt-4 max-w-4xl font-serif text-4xl leading-[1.08] tracking-tight text-forest sm:text-5xl lg:text-6xl"
          >
            {company.name}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-forest/65 sm:text-lg">
            Company filings and financial history, organized into a clear,
            source-linked record.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 self-start rounded-full border border-emerald-900/15 bg-emerald-900/5 px-3 py-1.5 text-sm font-medium text-forest lg:self-auto">
          <span
            aria-hidden="true"
            className="size-2 rounded-full bg-emerald-800"
          />
          {company.currentStatus}
        </div>
      </div>

      <dl className="mt-8 grid gap-x-8 gap-y-5 border-t border-forest/10 pt-5 sm:grid-cols-2 lg:grid-cols-[1fr_1.2fr_1.1fr_1.5fr]">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-forest/45">
            CIN
          </dt>
          <dd className="mt-1.5 break-all font-mono text-sm font-medium text-forest">
            {company.cin}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-forest/45">
            <CalendarDays size={13} aria-hidden="true" />
            Incorporated
          </dt>
          <dd className="mt-1.5 text-sm font-medium text-forest">
            {formatDisplayDate(company.incorporationDate)}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-forest/45">
            Company type
          </dt>
          <dd className="mt-1.5 text-sm font-medium text-forest">
            {company.companyType}
          </dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-forest/45">
            <MapPin size={13} aria-hidden="true" />
            Registered office
          </dt>
          <dd className="mt-1.5 text-sm font-medium leading-6 text-forest">
            {company.registeredOffice}
          </dd>
        </div>
      </dl>
    </section>
  );
}
