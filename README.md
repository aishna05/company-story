# FileSure Company Story

A mobile-first financial-intelligence experience that turns filing records into
a source-linked company story. The bundled example is **Tarangini Packaging
Private Limited**, a fictional company with synthetic records; it is not an
actual MCA submission or a verified company profile.

## Deployment

**Deployment URL:** https://company-story.vercel.app/

This is a static Vite application. It needs no backend, authentication, secrets,
or environment variables. Deploy the public GitHub repository with Vercel's
Vite preset, `npm run build` as the build command, and `dist` as the output
directory. The default filing JSON is fetched using Vite's base URL.

## Features

- Editorial company overview that distinguishes supplied data from unavailable
  profile details.
- INR-normalized revenue and profit trends, including negative profit and
  visible missing-year gaps.
- Chronological, source-linked story of annual results, director changes,
  share allotments, loans, and annual returns.
- Deterministic data-quality findings with evidence and explicit treatment.
- Searchable filing register with financial-year and form filters; duplicate
  identifiers are grouped and counted once while every original row remains
  inspectable.
- Browser-only JSON upload (10 MiB limit) and download of the complete active
  dataset.
- Empty, invalid-input, and load-error states; large result lists are limited
  progressively for usability.

## Technology

- React, TypeScript, and Vite
- Tailwind CSS
- Recharts and Lucide React
- Zod runtime validation
- Node's built-in test runner

## Data architecture

`public/data/filings.json` is the bundled source of truth: 19 original rows
with 18 unique filing identifiers. The source rows are not rewritten during
validation or analysis.

1. `src/data/filingsSchema.ts` validates the JSON envelope with Zod while
   allowing individual records to remain inspectable when fields are missing
   or malformed.
2. `src/domain/filingsTypes.ts` separates the raw dataset, parsed filing rows,
   derived annual summaries, story events, and quality issues.
3. `src/domain/analyzeFilings.ts` normalizes supported units to whole INR,
   selects annual comparison records, computes safe year-over-year changes,
   builds the timeline, and applies deterministic review rules.
4. React components render the analysis and expose the underlying source
   records. Upload and download run locally in the browser.

## Workflow

The same browser-side flow is used for the bundled example and a user's JSON
file. Uploads are checked before analysis; a failed load or an empty dataset
has its own visible state instead of looking like a successful company story.

```mermaid
flowchart TD
    A[Bundled filings JSON] --> C
    B[User selects JSON file] --> D{File readable and within 10 MiB?}
    D -- No --> E[Show upload error]
    D -- Yes --> F[Parse JSON and validate filings array]
    F -- Invalid --> E
    F -- Valid --> C[Validate dataset envelope]
    C --> G[Analyze source rows in browser]
    G --> H[Keep original rows and values]
    G --> I[Normalize supported money units to INR]
    G --> J[Build yearly summaries, timeline, and review findings]
    H --> K[Render company story]
    I --> K
    J --> K
    K --> L[Overview, chart, year-by-year story, data notes, filing register]
    K --> M[Download original active dataset]
    G --> N{Any filing rows?}
    N -- No --> O[Show empty-data state and coverage notes]
```

The diagram distinguishes the source from its interpretation. The analyzer
derives summaries and review signals without silently changing the original
values. Supported units are converted for comparison, while missing amounts
stay unavailable and uncertain interpretations are presented as review items.
The register and JSON download keep the source records available for checking.
Nothing is sent to a backend.

## Financial calculation methodology

The original JSON keeps the source value and its unit (`rupees`, `lakhs`, or
`crores`). The analysis layer converts values to whole INR using:

- rupees × 1
- lakhs × 100,000
- crores × 10,000,000

The chart formats revenue in crore and profit in lakh for readability. Missing
amounts stay unavailable. Growth is calculated only for consecutive financial
years with available values and a non-zero previous revenue. Profit-change
percentages are shown only when the previous profit is positive. Losses remain
negative.

The FY 2021-22 row marked “Revised” is used for comparison, while the earlier
row remains available and the relationship is labeled provisional because the
source does not explicitly identify what it supersedes.

## Known source-data issues and handling

- **Mixed units:** source amounts and units remain intact; derived comparisons
  use INR.
- **Duplicate S1081:** two identical source occurrences are preserved and
  visible, counted once, and grouped in the register. The `29/10/2019` date is
  normalized for display only because its identical peer supplies
  `2019-10-29`.
- **Missing FY 2020-21 accounts:** shown as an unavailable gap, never as zero.
- **FY 2021-22 revision:** S1171 is selected for comparison; S1166 and S1171
  remain traceable.
- **FY 2023-24 revenue:** the source says `8.91 lakhs`, which is used in the
  primary comparison. A separate chart bar shows the alternative
  `8.91 crores` interpretation as an unverified assumption; it does not replace
  the reported figure.
- **Loan chronology:** the repayment dated June 2019 precedes the registration
  dated January 2020. Both rows are preserved and loan status is unconfirmed.
- **Annual returns:** records are present for 2016-17, 2017-18, and 2022-23.
  Other years are described as “not in this data,” not as unfiled.
- **FY 2019-20 accounts date:** S1129 was filed on 12 January 2021. This is
  flagged for review, not declared late; the actual AGM date and applicable
  COVID-era extensions need verification.
- **Company profile:** CIN, status, registered office, and industry are not
  supplied, so the interface does not invent them.

All review signals are deterministic and traceable to source rows. They are not
claims of fraud or non-compliance.

## Local setup

Use Node.js 22.18 or later with npm:

```sh
npm ci
npm run dev
```

Run focused tests and create a production build:

```sh
npm test
npm run build
npm run preview
```

## Synthetic-data disclaimer

The bundled company, filings, and figures are fictional examples for a
software-engineering assignment. Uploaded files are processed locally; their
origin is not verified by this application. Nothing on this site is legal,
financial, or regulatory advice.
