import { executeLocalGraphQL } from "@/lib/local-graphql";
import type { CurrencyCode, Transaction, Summary } from "./types";

export const overviewQuery = `
  query Overview {
    transactions {
      id title merchant amount category kind date createdAt note
    }
    summary {
      balance income expenses savingsRate
    }
  }
`;

export async function requestGraphQL<T>(
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  return executeLocalGraphQL<T>(query, variables);
}

export function formatCurrency(value: number, currencyCode: CurrencyCode) {
  const locale = currencyCode === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode,
    maximumFractionDigits: 2,
  }).format(value);
}

export function getCurrencySymbol(currencyCode: CurrencyCode) {
  const locale = currencyCode === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: currencyCode,
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 0,
  }).formatToParts(0).find((part) => part.type === "currency")?.value ?? currencyCode;
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}

export function dateInputValue(value: string) {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatRangeDate(value: string) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })
    .format(new Date(`${value}T12:00:00`));
}

export function transactionMatchesDateRange(
  transaction: Transaction,
  startDate: string,
  endDate: string,
) {
  const createdDate = dateInputValue(transaction.createdAt);
  return (
    (!startDate || createdDate >= startDate) &&
    (!endDate || createdDate <= endDate)
  );
}

export type OverviewData = {
  transactions: Transaction[];
  summary: Summary;
};
