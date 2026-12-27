# Pennywise

A set of personal finance tools built with Next.js, React, Tailwind CSS, and GraphQL.

## Get started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the Pennywise home page. Choose **Expense tracker** to open `/expense`, **EMI calculator** to open `/emi-calculator`, **Currency converter** to open `/currency-converter`, or **Stock analysis** to open `/stock-analysis`. Transactions you add are saved in this browser's local storage. The app starts empty and does not load sample or database records.
On first use, Pennywise asks what to call you. You can skip the prompt and the app will display `username`; update your name later in Settings.

## Features

- Home page with links to the personal finance tools
- Currency converter with daily rates for supported world currencies
- Indian stock analysis with daily closing-price charts, technical indicators, and recent news
- EMI estimates with a selectable first payment date and estimated final EMI date, a principal-versus-interest chart, selectable 1–12 extra EMIs per year or a dated monthly top-up, and payoff-time and interest savings
- Overview cards for balance, monthly income and spending, and savings rate
- Six-month income and expense chart with a monthly category breakdown
- Transaction list with search, income/expense filters, editing, and deletion
- Inclusive date-range filtering based on when a transaction was created
- Form for recording and editing income or expenses
- Currency preference with INR as the default
- Light and dark appearance themes, with light as the default
- GraphQL operations for reading, creating, editing, and deleting transactions
- Browser-local transaction storage; no database request is made by the dashboard

## Project structure

- `app/page.tsx`, `app/expense/page.tsx`, `app/emi-calculator/page.tsx`, `app/currency-converter/page.tsx`, and `app/stock-analysis/page.tsx` define the routes.
- `components/home/`, `components/expense-tracker/`, `components/emi-calculator/`, `components/currency-converter/`, and `components/stock-analysis/` contain the page components.
- `components/dashboard/` contains reusable dashboard components.

The display currency can be changed from Preferences; the theme can be switched from the home page. Both preferences are saved in browser local storage, and the selected theme applies across all tools. Changing the expense tracker's display currency only changes formatting; it does not convert stored amounts using exchange rates.

The currency converter downloads exchange rates from Frankfurter's free, no-key API. Rates are cached in browser storage; entered amounts are converted in the browser and are not sent to the rates service.

## Stock analysis

Stock search and daily price history use Alpha Vantage when available, with Yahoo Finance as a no-key fallback for unsupported listings, request limits, or missing configuration; the page identifies the source and exchange used. Recent headlines come from Google News RSS. The chart shows weekly closing prices for the last year, while the current close and technical indicators use daily history. Valuation and company metrics (trailing and forward P/E, P/B, dividend yield, EPS, market capitalization, and return on equity) come from Yahoo Finance and may not be available for every listing. Prices are end-of-day data, not live quotes. Alpha Vantage's free tier currently allows 25 requests per day and one request per second. Successful stock searches, prices, and valuation metrics are cached server-side; headlines are cached for 30 minutes. Coverage can vary by Indian listing.

An Alpha Vantage key is optional: Yahoo Finance search and price history are used when the key is missing or Alpha Vantage reaches its request limit. To use Alpha Vantage as the primary source, create a free API key, copy `.env.example` to `.env.local`, and replace the placeholder with your key:

```env
ALPHA_VANTAGE_API_KEY=your_api_key
```

Restart the development server after adding the key. The key is read only by the server-side `/api/stock-analysis` route; do not prefix it with `NEXT_PUBLIC_` or commit `.env.local`.

## GraphQL API

The dashboard runs its GraphQL operations against browser local storage. Transactions are grouped by their transaction date into monthly keys using `pennywise.transactions.v1.YYYY-MM`, such as `pennywise.transactions.v1.2026-12`. Existing data in the previous single `pennywise.transactions.v1` key is migrated automatically the next time the app loads.

The existing `POST /api/graphql` endpoint remains available as a SQLite-backed API for future use. It supports `transactions` and `summary` queries, plus `createTransaction`, `updateTransaction`, and `deleteTransaction` mutations. Transactions include both their transaction date and creation timestamp; date-range filtering uses the creation timestamp. For example:

```json
{
  "query": "{ transactions { id title amount category kind date } summary { balance income expenses savingsRate } }"
}
```

## Scripts

- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm run start` — serve the production build
- `npm run lint` — run ESLint
- `npm run db:setup` — initialize the SQLite database for the standalone GraphQL API
- `npm run db:seed` — add sample data to the standalone GraphQL API database
