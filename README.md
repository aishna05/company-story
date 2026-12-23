# FileSure Company Story

A synthetic financial-intelligence experience that turns MCA-style company
filings into an understandable, source-linked company story. This take-home
project uses fictional records for Aarohan Technologies Private Limited; it is
not affiliated with, endorsed by, or connected to the Ministry of Corporate
Affairs or the fictional company.

## Deployment

**Production URL:** Pending the first Vercel deployment. Replace this line with
the public `*.vercel.app` URL after deployment.

The project is a static Vite application and does not require authentication,
server functions, environment variables, or a backend. Deploy it from the
public GitHub repository using the Vercel Vite preset, `npm run build` as the
build command, and `dist` as the output directory.

## Features

- Company identity, CIN, incorporation date, registered office, and status.
- Revenue and net-profit trends across FY 2020-21 to FY 2024-25.
- A chronological timeline of financial results, annual filings, director
  changes, and share-capital events.
- Deterministic data-quality findings with evidence, treatment, and raw source
  records.
- Searchable filing register with financial-year and form filters.
- Download of the complete original synthetic filing JSON, including duplicate,
  incomplete, and revised records.
- Responsive layouts, loading/error states, and empty search results.

## Technology stack

- React 19, TypeScript, and Vite
- Tailwind CSS
- Recharts
- Lucide React
- Zod runtime validation
- Node's built-in test runner

## Data architecture

The JSON files in `public/data/` are the source of truth:

- `company-filings.json` contains company metadata and 22 synthetic filing
  records.
- `anomaly-manifest.json` documents the ten deliberately planted data-quality
  cases and their expected handling.

At runtime, `src/data/loadDataset.ts` fetches both files and validates their
shapes and cross-record references with the schemas in `src/data/schema.ts`.
The original parsed JSON is retained separately from the validated records.
`src/domain/buildCompanyStory.ts` composes the data layer:

1. `normalizeFinancials.ts` creates a consistent, source-linked representation
   of financial statements without converting missing values to zero.
2. `calculations.ts` derives annual metrics using the explicitly configured
   comparison filing for each financial year.
3. `anomalyDetection.ts` applies deterministic rules and keeps source filing
   references with each issue.
4. `buildCompanyTimeline.ts` derives dated events and plain-English annual
   performance summaries from the validated records.
5. React components render the resulting typed company story; calculations
   and anomaly rules do not live in the components.

## Financial calculation methodology

All source financial amounts are absolute Indian rupees (`INR`, unit: rupee).
The interface formats values into lakh or crore for readability.

- Annual revenue, net profit, total assets, and total liabilities come from the
  configured AOC-4 comparison source for that financial year.
- Revenue growth is `(current revenue - previous revenue) / previous revenue ×
  100`. It is unavailable when either value is missing or the prior revenue is
  zero.
- Profit change uses the same formula only when the previous year's profit is
  positive. This avoids misleading percentages after a loss or from a zero
  baseline.
- Profit margin is `net profit / revenue × 100` when revenue is available and
  non-zero. Negative net profit remains negative and is presented as a loss.
- The Zod financial-statement schema checks the supplied income-statement and
  balance-sheet arithmetic. Derived metrics retain their source filing IDs.

## Known synthetic data anomalies

The manifest records the expected detection and handling for each case:

1. Duplicate FY 2021-22 AOC-4 identifier:
   `filing-aoc4-2021-22-duplicate` and `filing-aoc4-2021-22`.
2. Missing financial year on `filing-dir12-no-year`.
3. Null revenue on the partial duplicate AOC-4; it is not treated as zero.
4. Original and revised FY 2023-24 AOC-4 records; the revised filing is used
   for annual comparison while both remain accessible.
5. Invalid filing date `2024-13-32` on `filing-dir12-malformed-date`.
6. FY 2023-24 net loss of INR 1,800,000 (₹18 lakh).
7. An unusually large original FY 2023-24 revenue value, flagged for review;
   the revised INR 58,000,000 value is used in the annual comparison.
8. A company-name discrepancy in `filing-mgt7-2022-23`.
9. Director resignation and subsequent appointment:
   `filing-dir12-resignation` and `filing-dir12-successor`.
10. Two PAS-3 share-capital allotments, increasing paid-up capital from INR
    1,000,000 to INR 1,500,000 and then INR 3,500,000.

These are intentional synthetic examples. Unusual values and business events
are not labeled as fraud or non-compliance.

## Data-handling decisions

- Raw records are preserved; validation and derived values do not overwrite
  source data.
- Duplicate filings remain in the register and download. A duplicate is not
  counted as another annual comparison source.
- Original and revised filings remain separate and traceable. The configured
  active revision is selected for annual comparisons.
- Missing financial values remain unavailable, never zero-filled.
- Invalid dates are shown and flagged as supplied; no replacement date is
  guessed.
- Data-quality problems, unusual financial patterns, and informational
  business events are presented as different categories.
- The dataset and all records are synthetic, not actual MCA submissions.

## Local setup

Use Node.js 22.18 or later with npm.

```sh
npm ci
npm run dev
```

Run the tests and create a production build:

```sh
npm test
npm run build
npm run preview
```

Vite serves public JSON from the configured base path. For a non-root hosting
path, set Vite's `base` option and keep the JSON fetch and download URLs aligned
with that base.

## Disclaimer

All company and filing information in this repository is fictional and
synthetic, created solely for a software-engineering take-home project. It is
not legal, financial, or regulatory advice and must not be interpreted as an
actual company record or MCA filing.
