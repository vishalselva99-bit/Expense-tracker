import {
  ArrowLeftRight,
  Banknote,
  CreditCard,
  Gift,
  Home,
  ShoppingBag,
  Sparkles,
  Utensils,
  Zap,
  type LucideIcon,
} from "lucide-react";

export type Transaction = {
  id: string;
  title: string;
  merchant: string;
  amount: number;
  category: string;
  kind: "INCOME" | "EXPENSE";
  date: string;
  createdAt: string;
  note: string;
};

export type TransactionInput = Omit<Transaction, "id" | "createdAt">;

export type Summary = {
  balance: number;
  income: number;
  expenses: number;
  savingsRate: number;
};

export type DashboardPage = "Overview" | "Transactions";

export const currencyOptions = [
  { code: "INR", name: "Indian rupee" },
  { code: "USD", name: "US dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British pound" },
  { code: "CAD", name: "Canadian dollar" },
  { code: "AUD", name: "Australian dollar" },
] as const;

export type CurrencyCode = (typeof currencyOptions)[number]["code"];

export function isCurrencyCode(value: string | null): value is CurrencyCode {
  return currencyOptions.some((option) => option.code === value);
}

export const currencyStorageKey = "pennywise.currency.v1";
export const userNameStorageKey = "pennywise.user-name.v1";
export const themeStorageKey = "pennywise.theme.v1";
export const themePreferenceChangedEventName = "pennywise-theme-preference-changed";
export const defaultUserName = "username";

export type ThemePreference = "light" | "dark";

export function isThemePreference(value: string | null): value is ThemePreference {
  return value === "light" || value === "dark";
}

export const categories = [
  "Food & dining",
  "Housing",
  "Transport",
  "Shopping",
  "Utilities",
  "Health",
  "Subscriptions",
  "Income",
  "Other",
];

export const categoryStyle: Record<
  string,
  { icon: LucideIcon; color: string; background: string }
> = {
  "Food & dining": { icon: Utensils, color: "#b87636", background: "#fbf1e7" },
  Housing: { icon: Home, color: "#6875ac", background: "#eff0fa" },
  Transport: { icon: ArrowLeftRight, color: "#478e8a", background: "#eaf5f3" },
  Shopping: { icon: ShoppingBag, color: "#b66b83", background: "#faeef2" },
  Utilities: { icon: Zap, color: "#bc8a39", background: "#fbf5e8" },
  Health: { icon: Sparkles, color: "#4b8c70", background: "#eaf5ef" },
  Subscriptions: { icon: CreditCard, color: "#8170b2", background: "#f2effa" },
  Income: { icon: Banknote, color: "#39846a", background: "#e9f4ed" },
  Other: { icon: Gift, color: "#7d8983", background: "#f0f2f0" },
};
