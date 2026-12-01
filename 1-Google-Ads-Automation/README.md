# Google Ads Automation Scripts

A collection of custom Google Ads Scripts designed to automate routine account audits, protect ad spend, and improve operational efficiency across MCC (Manager) accounts.

## 1. MCC 404 Landing Page Link Checker (`404-link-checker.js`)

### Business Problem
Sending paid traffic to broken landing pages (HTTP 404/500 errors) wastes ad budget, lowers Quality Score, and hurts conversion rates—especially across large accounts with hundreds of active ads.

### How It Works
- Iterates through all child accounts under a Google Ads Manager Account (MCC).
- Extracts unique Final URLs from enabled and paused ads.
- Sends HTTP requests via `UrlFetchApp` to validate response status codes.
- Triggers an automated email alert listing the account, campaign, broken URL, and HTTP error code whenever a status greater than or equal to 400 is detected.

## 2. AI Search Term Intent & Negative Keyword Analyzer (`ai-search-term-analyzer.js`)

### Business Problem
Manual search term audits across high-spend accounts are time-consuming and often miss subtle irrelevant queries that drain budget.

### How It Works
- Queries the `search_term_view` resource via GAQL (Google Ads Query Language) for recent search queries.
- Sends each query alongside business context to the OpenAI API (`gpt-4o-mini`) requesting structured JSON classification.
- Categorizes intent (`HIGH_INTENT`, `INFORMATIONAL`, `IRRELEVANT`) and flags `ADD_NEGATIVE` candidates.
- Exports the audit log directly into a Google Sheet for rapid negative keyword implementation.
