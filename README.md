# Pennywise

A personal expense tracker built with Next.js, React, Tailwind CSS, and GraphQL.

## Get started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Transactions you add are saved in this browser's local storage. The app starts empty and does not load sample or database records.
On first use, Pennywise asks what to call you. You can skip the prompt and the app will display `username`; update your name later in Settings.

## Features

- Overview cards for balance, monthly income and spending, and savings rate
- Six-month income and expense chart with a monthly category breakdown
- Transaction list with search, income/expense filters, editing, and deletion
- Inclusive date-range filtering based on when a transaction was created
- Form for recording and editing income or expenses
- Currency preference with INR as the default
- Light and dark appearance themes, with light as the default
- GraphQL operations for reading, creating, editing, and deleting transactions
- Browser-local transaction storage; no database request is made by the dashboard

The display currency and theme can be changed from Preferences and are saved in browser local storage. Changing the currency only changes formatting; it does not convert stored amounts using exchange rates.

## GraphQL API

The dashboard runs its GraphQL operations against browser local storage. The existing `POST /api/graphql` endpoint remains available as a SQLite-backed API for future use. It supports `transactions` and `summary` queries, plus `createTransaction`, `updateTransaction`, and `deleteTransaction` mutations. Transactions include both their transaction date and creation timestamp; date-range filtering uses the creation timestamp. For example:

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
