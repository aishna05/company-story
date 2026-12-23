# Building a web app for FileSure

Conversation transcript

## Turn 1

### User

# PROJECT: FileSure – Tell a Company's Story
I'm working on a three-hour take-home engineering assignment for FileSure (filesure.in).

## 1. The actual problem
FileSure provides official Indian company and LLP records, including company master data, directors, financials, filings and original MCA documents.

The assignment is to build a web application that transforms raw company filing records into an understandable company story.

The target audience includes:

- Indian business owners
- Chartered Accountants
- Lawyers
- Finance professionals
A first-time visitor should understand the company's journey within approximately 60 seconds.

## 2. Dataset
I have not been provided with a JSON dataset.

We will create our own clearly labelled synthetic dataset.

Fictional company:

Aarohan Technologies Private Limited

Company details:

- CIN: U72900MP2020PTC012345
- Incorporation date: 15 September 2020
- Registered office: Indore, Madhya Pradesh, India
- Company type: Private Limited
- Industry: Information Technology
- Financial years: FY 2020-21 to FY 2024-25
Create approximately 20 MCA-style filing records across five financial years.

Include realistic examples of:

- AOC-4: Financial statement filing
- MGT-7: Annual return
- DIR-12: Director appointment/resignation
- PAS-3: Return of allotment
- ADT-1: Auditor appointment
- INC-20A: Commencement of business declaration
These are synthetic examples, not actual MCA submissions.

## 3. Financial data
Use these illustrative financial figures as the intended underlying annual story:

| Financial year | Revenue | Net profit |
| 2020-21 | ₹1.2 crore | ₹12 lakh |
| 2021-22 | ₹2.4 crore | ₹28 lakh |
| 2022-23 | ₹4.1 crore | ₹35 lakh |
| 2023-24 | ₹5.8 crore | -₹18 lakh |
| 2024-25 | ₹8.4 crore | ₹72 lakh |

Create detailed supporting financial information such as expenses, total assets, liabilities and equity. Keep all figures internally consistent unless an intentionally planted anomaly explains the discrepancy.

## 4. Deliberate data-quality problems
Include the following planted problems:

1. Duplicate AOC-4 filing.
2. Missing financial-year information.
3. Missing revenue value in one record.
4. Original and revised financial statement filings.
5. One malformed filing date.
6. Negative net profit in FY 2023-24.
7. An unusually large revenue increase.
8. Conflicting company information in two records.
9. A director resignation and subsequent appointment.
10. A share-capital change.
Don't make every unusual value an error. Some are genuine business events.

Document every planted anomaly separately so we can verify whether the application catches it.

## 5. Application requirements
The application must:

- Show the company overview and current status.
- Tell the company's story year by year.
- Show revenue and profit trends.
- Display financial metrics with correct calculations.
- Explain important company events.
- Detect and explain anomalies.
- Show how problematic data was handled.
- Provide a searchable filing register.
- Allow users to download the original JSON dataset.
- Work on mobile, tablet and desktop.
- Handle empty, invalid and unusually large inputs gracefully.

## 6. Technology stack
Use:

- React
- Vite
- TypeScript
- Tailwind CSS
- Recharts
- Lucide React
- Zod for data validation
Use local JSON data. A backend is not necessary.

## 7. Design direction
Do not create a generic admin dashboard.

I want a professional financial intelligence product that could plausibly be published on FileSure.

Visual direction:

- Editorial financial research aesthetic.
- Warm ivory/off-white background.
- Deep forest-green typography.
- Muted gold accents.
- White content surfaces.
- Restrained red and amber warning indicators.
- Inter or Geist typography.
- Generous spacing.
- Clear visual hierarchy.
- Professional financial charts.
- Subtle borders and restrained shadows.
The company story should be more visually important than a collection of metric cards.

## 8. Important engineering principles

- Never treat missing financial values as zero.
- Preserve the original JSON records.
- Keep original and cleaned values separate.
- Never silently delete duplicate records.
- Distinguish original and revised filings.
- Don't calculate growth percentages when the previous value is zero or unavailable.
- Correctly represent negative profit.
- Don't invent explanations for financial changes.
- Every anomaly must be traceable to a source record.
- Distinguish confirmed data errors from unusual values requiring review.
- Clearly disclose that all company records are synthetic.

## 9. How I want you to work
Act as a senior product engineer helping me build a production-quality take-home project.

Don't generate the entire application in one response.

Work in small, understandable steps.

Before implementing a feature:

1. Explain what we are building.
2. Explain the relevant technical decisions.
3. Identify edge cases.
4. Implement it.
5. Explain how to test it.
Don't introduce unnecessary libraries or complex architecture.

Keep the code modular, readable and easy for me to explain in a live interview.

I want to understand every important implementation decision rather than blindly copy code.

### Assistant

### Step 1 complete: app scaffold and data foundation

The starter app now loads and validates the synthetic company dataset. The 22 filing records span five financial years, and the separate [anomaly ledger](C:/Users/aishn/OneDrive/Desktop/company-story/public/data/anomaly-ledger.json) documents all ten planted data-quality cases and business events, each linked to its source record.

- [company-filings.json](C:/Users/aishn/OneDrive/Desktop/company-story/public/data/company-filings.json) preserves the source values, including the missing revenue, malformed date, duplicate filing, and original/revised statements.
- [schema.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/data/schema.ts) validates record shapes and financial arithmetic; [loadDataset.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/data/loadDataset.ts) also checks that ledger references resolve.
- [App.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/App.tsx) provides the initial company overview, synthetic-data notice, record counts, and source JSON download.
- The scaffold uses the requested React, Vite, TypeScript, Tailwind, Zod, Recharts, and Lucide stack.

**Verification:** production build passed; dependency audit reported zero vulnerabilities; runtime checks confirmed all 22 records and 10 ledger entries validate, financials balance, and the mobile layout has no horizontal overflow.

This is only the foundation—the year-by-year story, trend chart, and searchable filing register are not implemented yet. I left the pre-existing `README.md` deletion untouched.

---

## Turn 2

### User

Let's start with the data, not the UI.

Create a realistic synthetic JSON dataset for Aarohan Technologies Private Limited based on the project context.

Requirements:

1. Create approximately 20 filing records across FY 2020-21 to FY 2024-25.
2. Include AOC-4, MGT-7, DIR-12, PAS-3, ADT-1 and INC-20A examples.
3. Include company information, filing metadata, financial information, director information and share-capital information.
4. Include original and revised financial statement records.
5. Include all the deliberately planted anomalies from the project brief.
6. Make the records interconnected and chronologically sensible.
7. Use explicit units for all financial amounts.
8. Use ISO-style dates for valid dates.
9. Include source record IDs so every displayed insight can be traced back to its filing.
10. Include a dataset metadata field identifying this as synthetic data.
The five annual revenue and net-profit figures in the project brief should be represented as the intended reported annual values. Where an anomaly affects a filing, preserve the anomalous original record and explain which record should be used for the final financial comparison.

Also create a separate anomaly manifest containing:

- Anomaly ID.
- Affected filing ID.
- Anomaly type.
- Description.
- Expected detection.
- Expected handling.
- Severity.
Important:
Don't just randomly corrupt the dataset. Make every anomaly intentional and testable.

Return the complete JSON in a file called company-filings.json and a separate anomaly-manifest.json.

Validate the JSON structure and explain the relationships between the records.

### Assistant

Created the requested files:

- [company-filings.json](C:/Users/aishn/OneDrive/Desktop/company-story/public/data/company-filings.json): 22 synthetic filing records across FY 2020–21 to FY 2024–25, with INR-denominated financials and linked company, director, and share-capital details.
- [anomaly-manifest.json](C:/Users/aishn/OneDrive/Desktop/company-story/public/data/anomaly-manifest.json): 10 testable cases, each with severity, affected filing IDs, expected detection, and handling.

The manifest documents the FY 2023–24 original AOC-4’s ₹58 crore revenue outlier and identifies the revised AOC-4—with the intended ₹5.8 crore revenue and -₹18 lakh net profit—as the comparison source. It also covers the duplicate and incomplete FY 2021–22 filing, missing financial year, malformed date, company-name conflict, director changes, and share-capital allotments.

**Validation passed:** Zod structure and financial reconciliation checks, filing-reference checks, all five intended annual revenue/profit values, and the production build. The app’s data loader now reads the manifest; no new UI feature was added. The pre-existing `README.md` deletion remains untouched.

---

## Turn 3

### User

Now act as an independent data-quality auditor.

Inspect the generated company-filings.json and anomaly-manifest.json.

I want you to independently discover the problems rather than simply repeat the anomaly manifest.

Check:

- Duplicate filing identifiers.
- Duplicate filing content.
- Missing financial periods.
- Missing required fields.
- Invalid dates.
- Conflicting company information.
- Original versus revised filings.
- Revenue and profit inconsistencies.
- Incorrect financial units.
- Chronological inconsistencies.
- Director changes.
- Share-capital changes.
Compare your detected issues against the anomaly manifest.

Return:

1. Issues detected.
2. Issues missed.
3. False positives.
4. Suggested handling for every issue.
5. Whether the final financial figures can be calculated reliably.
Do not modify the dataset during this audit.

### Assistant

## 1. Issues detected

The [dataset](C:/Users/aishn/OneDrive/Desktop/company-story/public/data/company-filings.json) contains 22 records with 22 unique record IDs. All five years have AOC-4 and MGT-7 filings. The [manifest](C:/Users/aishn/OneDrive/Desktop/company-story/public/data/anomaly-manifest.json) contains all ten declared cases, and its filing references resolve.

- **Duplicate filing key:** The two FY 2021–22 AOC-4 records share the same form and filing number. Their contents are not exact duplicates: the repeated row is partial and has null revenue.
- **Missing data:** One DIR-12 omits its financial year; the duplicate AOC-4 has null revenue. Both are documented.
- **Invalid date:** `filing-dir12-malformed-date` has `2024-13-32`. It is the only invalid filing date I found.
- **Company-name conflict:** The FY 2022–23 MGT-7 reports “Aarohan Technology…” while the related AOC-4 and company profile say “Aarohan Technologies…”.
- **Revision and revenue outlier:** The FY 2023–24 original reports ₹58 crore revenue; the revised filing reports ₹5.8 crore. The selected comparison source is correctly the revised filing.
- **Financial arithmetic and units:** Complete statements reconcile for income, expenses, assets, liabilities, and equity. Amounts are explicitly in absolute INR rupees. Both PAS-3 allotments reconcile to the reported paid-up capital.
- **Director events:** Rohan Deshmukh’s resignation precedes Kavya Nair’s appointment. The events themselves are chronologically plausible.

## 2. Issues missed by the manifest

- **Incorrect director source link:** Meera Kulkarni’s profile cites `filing-dir12-malformed-date`, but that record is for Kavya Nair. Kavya’s profile, in turn, omits that source ID.
- **Filing array is not fully chronological:** The revised AOC-4 dated 2025-01-19 appears before the MGT-7 dated 2024-12-20. The dates are valid; the record order is not.
- **Auditor chronology needs review:** The first auditor appointment lists a term through 2025-09-30, but a “reappointment” begins 2022-11-30, with no intervening cessation recorded. Also, the first ADT-1 was filed 157 days after its listed appointment date. These are concerns to verify, not proof of a legal violation.
- **Director filing lag needs review:** Meera’s effective appointment date is 2020-10-15, while the DIR-12 filing date is 2021-04-12 (179 days later). Confirm the dates or represent any filing delay explicitly.
- **Manifest ID mismatch:** `revenue-growth-fy2024-25` affects the FY 2023–24 original filing, not FY 2024–25.
- **Tax sign semantics are unclear:** FY 2023–24 has `incomeTaxExpenseINR: -300000`. This reconciles as a tax benefit, but the data does not explain the negative sign.

## 3. False positives

I found no false-positive entries among the manifest’s ten cases. Treating the negative profit as a data error would be a false positive: it is mathematically consistent and should display as a loss. The director changes and share-capital increases are business events, not errors. The repeated AOC-4 is a duplicate **filing key**, but not an exact duplicate payload.

## 4. Suggested handling

- Keep both AOC-4 rows; exclude the incomplete duplicate from annual revenue calculations, without converting null to zero.
- Preserve the missing financial year and invalid date as supplied; flag them rather than infer or normalize values.
- Use the revised FY 2023–24 AOC-4 for comparisons; retain the original and flag its revenue outlier.
- Show both company names as reported, linked to their filings; don’t overwrite either with the canonical name.
- Correct the director-profile source links so Meera and Kavya point to their own records.
- Sort records by valid filing date when presenting them, while preserving source values.
- Verify auditor appointment/term dates and the delayed filing dates; add any missing cessation or late-filing information only if supported by source data.
- Rename the revenue anomaly ID to reflect FY 2023–24, and clarify that the negative tax amount represents a benefit.

## 5. Can the final figures be calculated reliably?

**Yes, using the explicit `financialComparisonSources` mapping.** It selects one complete source per year and the revised FY 2023–24 filing:

| Financial year | Revenue | Net profit |
|---|---:|---:|
| FY 2020–21 | ₹1.2 crore | ₹12 lakh |
| FY 2021–22 | ₹2.4 crore | ₹28 lakh |
| FY 2022–23 | ₹4.1 crore | ₹35 lakh |
| FY 2023–24 | ₹5.8 crore | -₹18 lakh |
| FY 2024–25 | ₹8.4 crore | ₹72 lakh |

These figures reconcile internally. They are synthetic, not independently verified MCA data. No dataset changes were made.

---

## Turn 4

### User

Before building the UI, design the TypeScript data architecture.

Create:

- Company type.
- Filing type.
- FinancialStatement type.
- DirectorChange type.
- ShareCapitalChange type.
- DataQualityIssue type.
- FinancialYearSummary type.
Use strict TypeScript types.

Design a clean separation between:

1. Original raw filing data.
2. Validated filing records.
3. Normalised financial data.
4. Derived company insights.
5. Data-quality issues.
Use Zod for runtime validation.

I don't want calculations or anomaly detection inside React components.

Show me the types and explain why each exists.

### Assistant

Implemented the data architecture in [types.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/types.ts). The requested types are [`Company`](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/types.ts:49), [`Filing`](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/types.ts:121), [`FinancialStatement`](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/types.ts:64), [`DirectorChange`](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/types.ts:94), [`ShareCapitalChange`](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/types.ts:101), [`DataQualityIssue`](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/types.ts:231), and [`FinancialYearSummary`](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/types.ts:221).

### Separation of responsibilities

1. **Raw source:** `RawCompanyDataset` and `RawAnomalyManifest` retain the fetched JSON. The loader keeps these originals separate from parsed data.
2. **Validated records:** Zod schemas in [schema.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/data/schema.ts) produce typed company and filing records. Passthrough validation retains unknown source fields; an intentionally missing year or malformed date remains available for quality handling.
3. **Normalized finances:** [normalizeFinancials.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/normalizeFinancials.ts) maps amounts into a consistent INR structure. Missing values become `null`, never zero; raw values remain preserved.
4. **Derived insights:** [deriveFinancialYearSummaries.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/deriveFinancialYearSummaries.ts) uses the explicit comparison-source mapping for revenue growth and profit margin. Growth is `null` when the prior revenue is missing or zero.
5. **Quality issues:** [mapManifestIssues.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/mapManifestIssues.ts) maps the known manifest entries into typed issues and calculates severity counts. These are manifest-backed entries—not claims that a dynamic detector ran.

[buildCompanyStory.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/buildCompanyStory.ts) assembles the layers; [loadDataset.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/data/loadDataset.ts) validates and loads them. React now reads the prepared model rather than performing the review-count calculation itself.

**Verification:** `npm run build` passes. A pipeline smoke test confirmed the five selected annual values, null preservation, growth calculations, and quality counts.

---

## Turn 5

### User

Now implement the financial calculation layer.

Create calculations.ts.

Requirements:

- Revenue by financial year.
- Net profit by financial year.
- Revenue growth percentage.
- Profit change percentage where meaningful.
- Profit margin.
- Total assets and liabilities.
- Missing-year detection.
- Original versus revised filing selection.
Use the correct financial statement for each year.

Never treat missing values as zero.

Never calculate misleading growth percentages.

Handle negative profit correctly.

Every calculated figure should retain its source filing IDs.

Create unit tests covering:

- Normal growth.
- Negative profit.
- Missing revenue.
- Zero previous-year revenue.
- Revised filings.
- Duplicate filings.
- Missing financial year.
Show expected versus actual test results.

### Assistant

Implemented [calculations.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/calculations.ts) and wired it into [buildCompanyStory.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/buildCompanyStory.ts), replacing the previous summary calculation so there’s one source for these results.

Each metric uses [`SourcedMetric`](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/types.ts:228): its value, source filing IDs, and—when unavailable—the reason. The calculation result also lists filings missing a financial year and configured years without a comparison source.

**Calculation policy:** use the dataset’s explicit filing selection; reject a superseded filing or a partial duplicate when a complete match exists. Missing values remain null. Revenue growth requires a nonzero prior revenue; profit change requires positive prior profit, but may show a decline into a current-year loss. Profit margin retains negative values. Reported assets and liabilities come from the selected statement.

### Expected vs. actual tests

Tests are in [calculations.test.mjs](C:/Users/aishn/OneDrive/Desktop/company-story/tests/calculations.test.mjs).

| Case | Expected | Actual |
|---|---|---|
| Normal growth | 50% revenue growth; 50% profit change | Pass |
| Negative profit | Preserve loss; -10% margin; -150% profit change from positive baseline | Pass |
| Missing revenue | Revenue, growth, and margin unavailable—not zero | Pass |
| Zero prior revenue | Growth unavailable | Pass |
| Revised filing | Select revised FY 2023–24 AOC-4 at ₹5.8 crore | Pass |
| Duplicate filing | Count one complete FY 2021–22 statement; reject selecting its partial duplicate | Pass |
| Missing financial year | Report the DIR-12 filing ID | Pass |
| Dataset integration | Match all five intended annual revenue/profit values | Pass |

`npm test`: **8 passed, 0 failed**. `npm run build`: **passed**.

---

## Turn 6

### User

Implement anomalyDetection.ts.

Use deterministic rules, not AI-generated guesses.

The application should detect:

- Duplicate filings.
- Missing fields.
- Invalid dates.
- Conflicting company metadata.
- Unusual revenue changes.
- Missing financial years.
- Conflicting original and revised filings.
- Unusual financial values.
Each issue must contain:

- Unique issue ID.
- Severity.
- Category.
- Affected filing ID.
- Financial year where available.
- Description.
- Evidence.
- Resolution or treatment.
- Whether it requires human review.
Distinguish between:

1. Confirmed data-quality problems.
2. Unusual financial patterns.
3. Informational business events.
Do not call a financial anomaly fraud or non-compliance.

Add tests against the anomaly manifest.

### Assistant

Implemented deterministic anomaly detection in [anomalyDetection.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/anomalyDetection.ts). Issues include stable IDs, severity, category, evidence, treatment, human-review status, and source filing IDs. The detector preserves input records and distinguishes data-quality problems, unusual financial patterns, and informational business events.

[buildCompanyStory.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/buildCompanyStory.ts) now uses detected issues rather than treating the manifest as detection output. Added manifest-based coverage and behavior tests in [anomalyDetection.test.mjs](C:/Users/aishn/OneDrive/Desktop/company-story/tests/anomalyDetection.test.mjs).

**Validation:** all 15 tests pass; the production build succeeds. Vite reports annotation warnings from the installed Zod dependency.

---

## Turn 7

### User

Now let's design the actual FileSure experience.

I want a premium editorial financial intelligence interface.

The main goal is that someone opening the page understands the company's history within 60 seconds.

Use the following page hierarchy:

1. Company header with identity, CIN, incorporation date and status.
2. Financial summary with revenue, net profit and filing count.
3. Revenue and profit trend visualisation.
4. Year-by-year company timeline.
5. Financial insights explaining growth and losses.
6. Data-quality issues with explanations of how they were handled.
7. Searchable filing register.
8. Original JSON download.
Design requirements:

- Strong editorial typography.
- Deep forest-green and warm ivory palette.
- Muted gold highlights.
- Restrained warning indicators.
- Comfortable whitespace.
- Clean and professional chart design.
- Good alignment and spacing.
- Clear distinction between primary and secondary information.
Avoid:

- Generic dashboard templates.
- Too many cards.
- Excessive gradients.
- Unnecessary animations.
- Tiny text.
- Overloaded charts.
Think about desktop and mobile separately.

First provide the layout and component hierarchy. Do not generate all code yet.

### Assistant

## Proposed page layout

### Desktop

```text
FileSure wordmark                                      Synthetic data · Download JSON

Aarohan Technologies Private Limited                  Active
Private Limited · Information Technology
CIN · Incorporation date · Indore, Madhya Pradesh

“Revenue grew from ₹1.2 crore to ₹8.4 crore over five years.
FY 2023–24 reported a loss; the revised statement is used for comparison.”

Revenue · Net profit · 22 filings

Revenue trend                         Net profit trend
(separate, aligned plots;              (zero baseline; loss shown below zero)
 shared financial-year labels)

Company timeline
FY 2020–21  ── filing highlights and dated events
FY 2021–22  ── filing highlights and share-capital event
...
FY 2024–25  ── filing highlights

Financial insights
Data quality and handling
Searchable filing register
Synthetic data disclosure · Download original JSON
```

The story lead makes the five-year arc apparent immediately. The trend area uses two aligned plots rather than a dual-axis chart, so revenue and profit remain easy to compare without conflating their scales. The timeline follows the charts and gives each year a short, source-linked summary.

### Mobile

- Stack the company identity and metadata; let the name wrap naturally.
- Show the three summary figures in a compact, readable layout without horizontal scrolling.
- Stack revenue and profit plots, retaining clear units and the profit zero line.
- Keep the timeline vertical, with compact year headings and events beneath each year.
- Present issues as concise expandable rows, with severity, explanation, treatment, and source filing.
- Change the filing register from a table to searchable filing cards; keep filters accessible without consuming the whole screen.
- Keep the JSON download and synthetic-data notice at the bottom of the page.

## Component hierarchy

```text
<AppShell>
  <SiteHeader />                         // FileSure identity, synthetic-data label
  <main>
    <CompanyHeader />                    // Name, status, CIN, incorporation, office
    <CompanyStoryLead />                 // Brief factual five-year summary
    <FinancialSummary />                 // Revenue, net profit, filing count
    <FinancialTrends>
      <RevenueChart />
      <ProfitChart />
    </FinancialTrends>
    <CompanyTimeline>
      <FinancialYearEntry />             // One per year; filing and event highlights
    </CompanyTimeline>
    <FinancialInsights />                // Factual growth and loss observations
    <DataQualitySection>
      <DataQualityIssue />                // What was flagged and how it was handled
    </DataQualitySection>
    <FilingRegister>
      <FilingSearch />
      <FilingFilters />
      <FilingList />                     // Responsive table/cards
    </FilingRegister>
  </main>
  <DatasetFooter>
    <SyntheticDataDisclosure />
    <DownloadOriginalJson />
  </DatasetFooter>
</AppShell>
```

## Visual direction

Use a warm ivory page background, forest-green headings, white content surfaces, and muted gold for restrained emphasis. Keep the company name and year headings editorial and prominent; use comfortably sized body text and tabular numerals for financial figures. Warnings should use subdued amber or red, with clear labels rather than color alone.

The main timeline and trend area should carry more visual weight than the issue list or filing register. Filing IDs should remain visible as traceable sources, but visually secondary to the story. No code has been generated yet.

---

## Turn 8

### User

Now implement the approved design using React, Vite, TypeScript, Tailwind CSS, Recharts and Lucide React.

Create reusable components:

- CompanyHeader
- FinancialSummary
- FinancialChart
- CompanyTimeline
- FinancialInsights
- DataQualityPanel
- FilingRegister
- JsonDownload
- EmptyState
- ErrorState
Requirements:

- All figures must come from the data layer.
- No hardcoded calculated metrics.
- Use proper loading and error states.
- Keep components small and readable.
- Use semantic HTML.
- Ensure keyboard accessibility.
- Avoid unnecessary dependencies.
Implement the application incrementally and explain each file.

Start by implementing the company header, financial summary and financial charts.

### Assistant

Implemented the first UI slice: company identity, financial summary, and trends. The timeline, insights, issue panel, and filing register remain for later increments.

- [CompanyHeader.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/components/CompanyHeader.tsx) presents company identity, status, CIN, incorporation date, and registered office.
- [FinancialSummary.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/components/FinancialSummary.tsx) displays the latest year’s sourced revenue and profit, plus filing count.
- [FinancialChart.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/components/FinancialChart.tsx) renders separate revenue and profit charts, with losses below zero and source filing IDs available for each year.
- [formatters.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/utils/formatters.ts) handles INR display and preserves unavailable values instead of showing zero.
- [EmptyState.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/components/EmptyState.tsx) and [ErrorState.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/components/ErrorState.tsx) provide reusable accessible states.
- [App.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/App.tsx) composes the components and retains loading, validation-error, synthetic-data, and JSON-download UI.

Validated in the browser at mobile and desktop widths; corrected a narrow-screen horizontal overflow. `npm.cmd test` passes all 15 tests and `npm.cmd run build` succeeds. Vite does warn that the generated 800 KB JavaScript chunk exceeds its 500 KB advisory threshold.

---

## Turn 9

### User

Implement the company timeline.

I want it to tell the company's story, not simply list filing dates.

Use actual events derived from the synthetic filing records.

Include:

- Incorporation.
- Commencement of business.
- Financial performance milestones.
- Director appointments and resignations.
- Share-capital changes.
- Annual filing events.
- Financial loss and recovery.
For each event, show:

- Financial year or date.
- Event title.
- Plain-English explanation.
- Source filing reference.
Don't invent business events or causes that are not supported by the source data.

Keep the timeline readable on mobile.

### Assistant

Implemented a **data-driven company timeline** and placed it after the financial charts.

- [buildCompanyTimeline.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/buildCompanyTimeline.ts) derives 18 chronological events: incorporation, commencement, director changes, share allotments, annual results, and AOC-4/MGT-7 filings. Financial narratives use the calculation layer’s selected statements and growth values; they state the loss and return to profit without inventing causes.
- [CompanyTimeline.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/components/CompanyTimeline.tsx) renders semantic, mobile-friendly entries with source filing references.
- [types.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/types.ts) and [schema.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/data/schema.ts) add typed timeline events and commencement declarations.
- [buildCompanyStory.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/buildCompanyStory.ts) adds the timeline to derived insights; [App.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/App.tsx) displays it.

The incorporation date is sourced from the company profile because the dataset contains no incorporation filing; the UI says so explicitly. The duplicate AOC-4 is not presented as a second annual filing, while both original and revised FY 2023–24 statements remain traceable.

**Validation:** all 21 tests pass; the build succeeds. Browser checks confirmed 18 events and no horizontal overflow at 320px. Vite still reports a bundle-size advisory for the existing Recharts bundle.

---

## Turn 10

### User

Implement the data-quality section.

I want users to understand not only what is wrong, but also how the application handled it.

For each issue display:

- Severity.
- Issue category.
- Affected year.
- Original value or filing reference.
- What was detected.
- How it was handled.
- Whether manual verification is required.
Use expandable details for technical explanations.

The design should be reassuring and transparent, not alarming.

Keep the original source record accessible.

Separate informational notices from actual data-quality problems.

### Assistant

Implemented the data-quality section in [DataQualityPanel.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/components/DataQualityPanel.tsx), integrated into [App.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/App.tsx).

Findings are grouped separately as **data-quality problems**, **financial patterns for context**, and **informational company events**. Each issue shows severity, category, affected year, filing form/number and record ID, detection description, handling, and whether manual verification is required. Expandable details expose rule evidence and the preserved raw filing JSON; long records are explicitly truncated with a link to download the complete dataset.

**Validation:** all 21 tests pass; the production build succeeds. Browser checks confirmed 14 issue cards and no horizontal overflow at 320px. Vite continues to report its bundle-size advisory.

---

## Turn 11

### User

Implement the filing register and download functionality.

Filing register:

- Search by filing name or ID.
- Filter by financial year.
- Filter by filing type.
- Show filing date.
- Show filing status.
- Distinguish original and revised filings.
- Allow viewing filing details.
JSON download:

- Download the complete original synthetic dataset.
- Preserve all original records, including problematic ones.
- Don't silently clean or remove duplicate records.
- Use a meaningful filename.
- Provide understandable feedback when download is triggered.
Clearly label the dataset as synthetic.

Test the downloaded JSON by parsing it again and checking record counts.

### Assistant

Implemented the filing register and original JSON download.

- Added searchable filing rows, year/type filters, expandable filing and raw-source details, and clear handling for duplicate, revised, missing-year, and malformed-date records in [FilingRegister.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/components/FilingRegister.tsx).
- Integrated the register and reusable download control in [App.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/App.tsx). Downloads retain the original dataset and use a descriptive filename with visible feedback.
- Added a test in [datasetDownload.test.mjs](C:/Users/aishn/OneDrive/Desktop/company-story/tests/datasetDownload.test.mjs) that parses the JSON and verifies all 22 records, including the duplicate and original/revised filings.

**Verification:** all 23 tests pass; the production build succeeds. Browser checks confirmed filtering, download feedback, and no horizontal overflow at 320px. The served download URL returned valid synthetic JSON with 22 records. The build still reports a large Recharts bundle advisory.

---

## Turn 12

### User

Review the complete project as a senior engineer at FileSure evaluating an internship take-home submission.

Be strict.

Evaluate:

1. Does the application tell a meaningful company story?
2. Are all financial calculations accurate?
3. Are all deliberately planted anomalies detected?
4. Are the original records preserved?
5. Are the data-handling decisions transparent?
6. Does the interface look production-ready?
7. Does the mobile experience work properly?
8. Are invalid and empty inputs handled?
9. Is the code understandable?
10. Can I explain the architecture in a live interview?
Compare the detected anomalies against anomaly-manifest.json.

Identify the five most serious remaining weaknesses.

Don't add features just to make the project larger.

Give me a final deployment checklist and a concise explanation of the architecture.

### Assistant

## Verdict

**Strong take-home foundation; not production-ready yet.** The data layer is careful and explainable, and the interface has a clear editorial direction. The main gaps are accessibility, user-visible financial coverage, failure handling, and production verification.

## Evaluation

| Area | Assessment |
|---|---|
| Company story | **Good.** The timeline connects incorporation, leadership and capital events, annual filings, growth, loss, and recovery without inventing causes. |
| Financial calculations | **Accurate for this dataset.** The selected statements produce the intended annual figures, and the complete statements pass the schema’s accounting checks. Derived revenue growth is 100%, 70.8%, 41.5%, and 44.8%; profit change is 133.3%, 25%, and −151.4%, then unavailable after the loss year. Margins are 10.0%, 11.7%, 8.5%, −3.1%, and 8.6%. See [calculations.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/calculations.ts) and [company-filings.json](C:/Users/aishn/OneDrive/Desktop/company-story/public/data/company-filings.json). |
| Anomaly detection | **All 10 manifest cases detected** by type, affected filing, and severity. Details below. |
| Original records | **Good.** Raw data is retained, and download points to the original static JSON, including the duplicate, missing value, and revisions. |
| Transparency | **Good, with a wording defect.** Issues link to evidence and explain treatment. One generated description says “net loss of -1800000 INR,” which applies “loss” and a negative sign at once. |
| Interface | **Polished and coherent**, but key computed metrics are not surfaced, and accessibility needs work. |
| Mobile | **No horizontal overflow** measured at 320, 768, and 1440px. This is a useful check, not a full device or assistive-technology audit. |
| Invalid/empty inputs | **Partial.** Invalid filing dates are preserved and flagged. Structurally invalid data fails into an error state; a genuinely empty filing set cannot pass the current schema. |
| Code and architecture | **Understandable and interview-explainable.** Responsibilities are reasonably separated. Runtime anomaly rules live in code; the manifest is a validation/test oracle. |

## Manifest comparison

Compared against [anomaly-manifest.json](C:/Users/aishn/OneDrive/Desktop/company-story/public/data/anomaly-manifest.json), **no planted case was missed**, and all 10 severity values match.

| Planted case | Result |
|---|---|
| Duplicate AOC-4 | Detected; both records retained, complete peer selected. |
| Missing financial year | Detected; year remains unknown. |
| Missing revenue | Detected; null is retained, not treated as zero. |
| Original and revised filings | Detected and linked; revised record selected for comparison. |
| Malformed filing date | Detected and preserved as supplied. |
| Negative net profit | Detected as a review pattern, not a confirmed error. |
| Large revenue increase | Detected on the original FY 2023–24 filing at about 1,314.6%; revised value used for comparison. |
| Company information conflict | Detected against the canonical profile. |
| Director resignation and appointment | Detected as informational events. |
| Share-capital changes | Detected as informational events. |

The detector produces **14 findings**: the 10 manifest cases plus four additional director/share-capital event notices. Those extra notices correspond to real synthetic records, not false positives. One test limitation: the manifest test checks issue type, filing ID, and severity, but does not systematically assert every `expectedDetection` and `expectedHandling` statement. See [anomalyDetection.test.mjs](C:/Users/aishn/OneDrive/Desktop/company-story/tests/anomalyDetection.test.mjs) and [anomalyDetection.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/anomalyDetection.ts).

## Five most serious remaining weaknesses

1. **Small-text contrast is below WCAG AA.** The gold eyebrow color against ivory measures about **3.46:1**; muted forest text at 45% opacity on ivory is about **2.45:1**. Both are below 4.5:1 for normal text. Review the palette in [index.css](C:/Users/aishn/OneDrive/Desktop/company-story/src/index.css) and the repeated muted-label styles.
2. **The UI doesn’t expose all the useful calculations.** The data layer computes margins, profit changes, assets, and liabilities, but the summary mainly shows revenue, net profit, and filing count. There’s no distinct financial-insights section; the timeline carries much of the narrative instead. See [FinancialSummary.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/components/FinancialSummary.tsx) and [FinancialChart.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/components/FinancialChart.tsx).
3. **Data validation is all-or-nothing.** A malformed required structure can prevent the entire company story from loading, and the error state offers no retry. Also, the schema’s company-source references make an empty filing set invalid, so the in-page empty states do not cover that load path. See [schema.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/data/schema.ts), [loadDataset.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/data/loadDataset.ts), and [ErrorState.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/components/ErrorState.tsx).
4. **Large-input performance needs attention.** The production build emits an **832.51 kB** JavaScript chunk (**243.82 kB gzip**) and a chunk-size warning. Some anomaly rules also scan filings from inside other filing loops. Fine for 22 records, but not demonstrated for unusually large input.
5. **Deployment and UI verification are incomplete.** Data fetches and download links use root-absolute `/data/...` paths, which can fail when hosted under a subpath. The test suite is Node-based and has no committed UI or accessibility tests; the working tree also has no useful setup/deployment guide.

## Deployment checklist

- [ ] Choose a static host and confirm it serves the app at `/`, or configure Vite’s base path and update JSON fetch/download URLs.
- [ ] Confirm both JSON files are published at the paths expected by [loadDataset.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/data/loadDataset.ts).
- [ ] Install reproducibly with `npm ci`; document the supported Node version.
- [ ] Run `npm.cmd test` and `npm.cmd run build` in CI; both pass locally (23 tests).
- [ ] Serve the built `dist` directory and verify the site, source JSON, and downloaded 22-record file on the target host.
- [ ] Check keyboard navigation, screen-reader labels, and text contrast; add a browser/accessibility test pass.
- [ ] Verify missing assets, invalid JSON, and network failures produce a usable recovery path.
- [ ] Recheck 320px mobile, tablet, and desktop on the deployed build.
- [ ] Keep the synthetic-data disclosure prominent and confirm no real company data or secrets are included.

## Architecture, briefly

Static JSON is fetched and validated with Zod; the raw dataset is retained separately from validated records. The story builder normalizes financial statements, calculates sourced annual metrics, applies deterministic anomaly rules, and derives timeline events. React components render those typed results without owning the business calculations. The relevant boundaries are [loadDataset.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/data/loadDataset.ts), [buildCompanyStory.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/buildCompanyStory.ts), [types.ts](C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/types.ts), and [App.tsx](C:/Users/aishn/OneDrive/Desktop/company-story/src/App.tsx).

---

## Turn 13

### User

Prepare this project for public deployment.

I want to:

1. Push all source code to a public GitHub repository.
2. Deploy the React application using Vercel's free hosting.
3. Ensure the application works without authentication.
4. Verify all asset and JSON paths work in production.
5. Ensure the JSON download works from the deployed website.
6. Add a professional README.
The README should include:

- Project overview.
- Technology stack.
- Features.
- Data architecture.
- Financial calculation methodology.
- Known data anomalies.
- Data-handling decisions.
- Local setup instructions.
- Deployment link.
- Synthetic data disclaimer.
Don't include secrets, API keys or private credentials.

### Assistant

The production preview now serves the built JS/CSS and both JSON files successfully without authentication; the filings JSON parses to 22 records. Tests and build pass. I’m preparing the requested source commit, then I’ll try a non-interactive push; if account authorization blocks it, I’ll ask you to authorize through GitHub/Vercel rather than request credentials.

---

## Turn 14

### User

?

### Assistant

The complete source is pushed to the **public** [aishna05/company-story](https://github.com/aishna05/company-story) repository in commit `f52c7ac`. The README is published, `.env` files and Vercel config are ignored, and data paths use Vite’s base URL. Tests pass (23/23), and the production build succeeds. I also verified the built JS, CSS, and both JSON files return HTTP 200 without authentication.

**Vercel deployment isn’t complete:** authorization did not finish, so there is no real deployment URL yet. The [README.md](C:/Users/aishn/OneDrive/Desktop/company-story/README.md) marks the URL as pending rather than inventing one.

### Manual Vercel steps

1. Sign in to Vercel and import `aishna05/company-story` from GitHub.
2. Select Vercel’s **Vite** preset, with repository root `.`, install command `npm ci`, build command `npm run build`, and output directory `dist`.
3. Leave environment variables empty; this static app has no backend or secrets. Deploy on the free Hobby plan.
4. Open the generated public `*.vercel.app` URL. Visitors won’t need to sign in.
5. Verify the app and these public paths:
   - `/data/company-filings.json` — should return valid JSON with 22 synthetic filing records.
   - `/data/anomaly-manifest.json` — should return the manifest with 10 cases.
   - Use the download control and confirm it saves the original dataset as `aarohan-technologies-synthetic-company-filings.json`.
6. Replace the pending deployment note in the README with the generated URL, then commit and push that update.

The build still emits a Recharts bundle-size warning; deployment should work, though bundle optimization remains a follow-up.

---

## Turn 15

### User

```
{
 "note": "This company and every figure are made up.",
 "company": "Tarangini Packaging Private Limited",
 "filings": [
  {
   "id": "S1001",
   "form": "Incorporation",
   "filed": "2016-07-11",
   "financial_year": null,
   "directors": [
    "Meera Joshi",
    "Arvind Rao"
   ],
   "capital_inr": 100000
  },
  {
   "id": "S1014",
   "form": "Accounts",
   "filed": "2017-10-28",
   "financial_year": "2016-17",
   "unit": "rupees",
   "revenue": 1840000,
   "profit": -310000
  },
  {
   "id": "S1015",
   "form": "Annual return",
   "filed": "2017-11-26",
   "financial_year": "2016-17",
   "shareholders": 2
  },
  {
   "id": "S1042",
   "form": "Accounts",
   "filed": "2018-10-30",
   "financial_year": "2017-18",
   "unit": "lakhs",
   "revenue": 96.4,
   "profit": 4.1
  },
  {
   "id": "S1043",
   "form": "Annual return",
   "filed": "2018-11-29",
   "financial_year": "2017-18",
   "shareholders": 2
  },
  {
   "id": "S1077",
   "form": "Share allotment",
   "filed": "2019-02-15",
   "financial_year": null,
   "shares": 15000,
   "raised_inr": 4500000
  },
  {
   "id": "S1081",
   "form": "Accounts",
   "filed": "29/10/2019",
   "financial_year": "2018-19",
   "unit": "lakhs",
   "revenue": 214.7,
   "profit": 18.2
  },
  {
   "id": "S1081",
   "form": "Accounts",
   "filed": "2019-10-29",
   "financial_year": "2018-19",
   "unit": "lakhs",
   "revenue": 214.7,
   "profit": 18.2
  },
  {
   "id": "S1102",
   "form": "Loan registered",
   "filed": "2020-01-20",
   "financial_year": null,
   "lender": "Sample Bank",
   "amount_inr": 12000000
  },
  {
   "id": "S1129",
   "form": "Accounts",
   "filed": "2021-01-12",
   "financial_year": "2019-20",
   "unit": "lakhs",
   "revenue": 198.3,
   "profit": -22.6
  },
  {
   "id": "S1130",
   "form": "Director left",
   "filed": "2020-12-02",
   "financial_year": null,
   "name": "Arvind Rao"
  },
  {
   "id": "S1131",
   "form": "Director joined",
   "filed": "2020-12-02",
   "financial_year": null,
   "name": "Farah Khan"
  },
  {
   "id": "S1166",
   "form": "Accounts",
   "filed": "2022-10-27",
   "financial_year": "2021-22",
   "unit": "lakhs",
   "revenue": 402.9,
   "profit": 31.5
  },
  {
   "id": "S1171",
   "form": "Accounts",
   "filed": "2022-12-15",
   "financial_year": "2021-22",
   "unit": "lakhs",
   "revenue": 412.9,
   "profit": 29.8,
   "note": "Revised"
  },
  {
   "id": "S1190",
   "form": "Loan repaid",
   "filed": "2019-06-30",
   "financial_year": null,
   "lender": "Sample Bank",
   "amount_inr": 12000000
  },
  {
   "id": "S1204",
   "form": "Accounts",
   "filed": "2023-10-29",
   "financial_year": "2022-23",
   "unit": "crores",
   "revenue": 6.38,
   "profit": 0.54
  },
  {
   "id": "S1205",
   "form": "Annual return",
   "filed": "2023-11-28",
   "financial_year": "2022-23",
   "shareholders": 5
  },
  {
   "id": "S1239",
   "form": "Accounts",
   "filed": "2024-10-30",
   "financial_year": "2023-24",
   "unit": "lakhs",
   "revenue": 8.91,
   "profit": 0.77
  },
  {
   "id": "S1266",
   "form": "Accounts",
   "filed": "2025-10-30",
   "financial_year": "2024-25",
   "unit": "lakhs",
   "revenue": 1124.6,
   "profit": 102.3
  }
 ]
}
```
Read `filings.json` (attached) and replace all Aarohan data with it. Before coding, list every data problem you find and how you'd handle each, and wait for my approval. Don't silently correct values. Then design a mobile-first page: summary, revenue and profit chart, year-by-year story, problems, collapsed raw filings, and JSON upload with empty and error states



### Assistant

I caught a material conversion error while checking the normalized figures: I used a 10×-too-large value for crores in my prior summary. I’m pausing implementation to correct the review before proceeding; the public repository has not been changed.

---

## Turn 16

### User

Problem | Suggested handling

Money is in rupees, lakhs and crores | Convert to one unit and say so

S1081 appears twice, one dated `29/10/2019` | Count once, normalise the date

FY 2021-22 was revised (revenue ₹402.9 → ₹412.9 lakh, profit ₹31.5 → ₹29.8 lakh) | Use the revision, show the change

FY 2023-24 revenue is "8.91 lakhs", between ₹6.38 crore and ₹11.25 crore | Probably crores. Flag it, and label any correction as an assumption

Loan repaid (June 2019) before it was registered (January 2020) | Don't guess; mark the loan status as unconfirmed

No FY 2020-21 accounts | Show a visible gap, never zero

Annual returns missing for 2018-19 to 2021-22, 2023-24 and 2024-25 | Say "not in this data", not "not filed"

FY 2019-20 accounts filed in January 2021 | Note as possibly late; check that year's extended deadlines

### Assistant

Implemented the Tarangini migration locally.

- Added the supplied 19-row dataset and a Zod-backed analysis layer in [filings.json](</C:/Users/aishn/OneDrive/Desktop/company-story/public/data/filings.json>) and [analyzeFilings.ts](</C:/Users/aishn/OneDrive/Desktop/company-story/src/domain/analyzeFilings.ts>).
- Built the mobile-first company story, charts, issue explanations, searchable register, and local JSON upload/download in [App.tsx](</C:/Users/aishn/OneDrive/Desktop/company-story/src/App.tsx>) and the new filing components.
- Preserved raw values and rows. S1081 is grouped and counted once; the FY 2021–22 revision is selected with its changes shown; FY 2023–24’s possible crore value is a separate, unverified scenario. Missing periods remain gaps, and loan status stays unconfirmed.
- Updated the [README](</C:/Users/aishn/OneDrive/Desktop/company-story/README.md>) and added focused tests in [filings.test.mjs](</C:/Users/aishn/OneDrive/Desktop/company-story/tests/filings.test.mjs>).

**Verification:** all 12 tests pass; the production build succeeds; preview returned HTTP 200 for the app, bundle, and JSON. Browser checks at mobile width found no horizontal overflow. The JSON round-trip test retained all 19 rows. Vite still reports a large Recharts bundle advisory.

I left [index.css](</C:/Users/aishn/OneDrive/Desktop/company-story/src/index.css>) unchanged, as requested. The FY 2019–20 filing is flagged for deadline review, not declared late; the dataset lacks the AGM date, and I could not verify the official MCA circular because its endpoint returned 403. These changes have **not** been pushed or deployed; the README’s deployment URL remains pending.

---

## Turn 17

### User

Audit this project. Do not change any code yet.

Context: This is a take-home for FileSure. The page must turn the filings in
https://careers.filesure.in/public/data/filings.json into a story a business
owner understands in a minute. Users are CAs, lawyers and business owners.
If you cannot open that URL, stop and ask me for the file.

For every check, answer PASS, FAIL or PARTIAL with evidence (file and line,
test output or screenshot). If you cannot verify something, say NOT VERIFIED.
Do not assume it works.

1. DATA
- Does the app use FileSure's file unchanged? Compare it record by record.
- Is any company, filing or finding invented or hardcoded?
- Independently list every problem in the data. Then show whether the app
  detects each one, how it handles it and what the user sees.
- Make a table by financial year: raw revenue and profit, unit, displayed
  values, source filing ID. Recalculate every conversion.
- Is any value corrected, guessed or zero-filled without telling the user?

2. STORY
- Does it show what happened year by year, including years with gaps?
- Does it show how revenue and profit changed, including losses?
- Is every sentence supported by the data?
- List jargon or internal IDs a business owner would not understand.

3. DESIGN
- Screenshot at 360px, 390px, 768px and 1280px.
- Check for horizontal scrolling, overlapping or unreadable chart labels,
  small tap targets, weak contrast and keyboard access.
- Report total page height at 390px and what is visible on the first screen.

4. INPUT STATES
Test: empty file, empty filings list, invalid JSON, wrong structure, missing
fields, text instead of numbers, unknown unit, unknown form type, 500 filings,
and a very long company name. Say what the screen shows for each.

5. DELIVERY
- Run tests and the production build.
- Is the latest code pushed and deployed? Does the live link work without
  sign-in?
- Is the README accurate?

End with a list of failures ordered by importance, each with a suggested fix.
Wait for my approval before editing.

### Assistant

The local JSON matches the accessible FileSure source across all 19 records and the synthetic note. The public `main` ref still points to the earlier commit containing the old dataset; the current Tarangini implementation is uncommitted locally. I’m now bringing up the local app for the requested viewport and input-state checks.

---
