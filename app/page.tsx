"use client";

import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  LoaderCircle,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { CashFlowChart } from "@/components/dashboard/cash-flow-chart";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DateRangeModal } from "@/components/dashboard/date-range-modal";
import { NamePromptModal } from "@/components/dashboard/name-prompt-modal";
import { Greeting, Sidebar } from "@/components/dashboard/navigation";
import { SettingsModal } from "@/components/dashboard/settings-modal";
import { SpendingBreakdown } from "@/components/dashboard/spending-breakdown";
import { SummaryCard } from "@/components/dashboard/summary-card";
import { TransactionModal } from "@/components/dashboard/transaction-modal";
import { TransactionTable } from "@/components/dashboard/transaction-table";
import { TransactionsView } from "@/components/dashboard/transactions-view";
import {
  currencyStorageKey,
  defaultUserName,
  isCurrencyCode,
  isThemePreference,
  themeStorageKey,
  userNameStorageKey,
  type CurrencyCode,
  type DashboardPage,
  type Summary,
  type ThemePreference,
  type Transaction,
  type TransactionInput,
} from "@/components/dashboard/types";
import {
  formatCurrency,
  formatRangeDate,
  overviewQuery,
  requestGraphQL,
  transactionMatchesDateRange,
  type OverviewData,
} from "@/components/dashboard/utils";

export default function HomePage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<Summary>({
    balance: 0,
    income: 0,
    expenses: 0,
    savingsRate: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [createdDateRange, setCreatedDateRange] = useState({ start: "", end: "" });
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>("INR");
  const [theme, setTheme] = useState<ThemePreference>("light");
  const [userName, setUserName] = useState(defaultUserName);
  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  const [activePage, setActivePage] = useState<DashboardPage>("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadCurrencyPreference() {
      await Promise.resolve();
      try {
        const savedCurrency = localStorage.getItem(currencyStorageKey);
        if (active && isCurrencyCode(savedCurrency)) setCurrencyCode(savedCurrency);
      } catch (storageError) {
        if (!active) return;
        setSettingsError(
          storageError instanceof Error
            ? `Could not read your currency preference: ${storageError.message}`
            : "Could not read your currency preference.",
        );
      }
    }

    void loadCurrencyPreference();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadThemePreference() {
      await Promise.resolve();
      try {
        const savedTheme = localStorage.getItem(themeStorageKey);
        if (active && isThemePreference(savedTheme)) setTheme(savedTheme);
      } catch (storageError) {
        if (!active) return;
        setSettingsError(
          storageError instanceof Error
            ? `Could not read your theme preference: ${storageError.message}`
            : "Could not read your theme preference.",
        );
      }
    }

    void loadThemePreference();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    let active = true;

    async function loadUserName() {
      await Promise.resolve();
      try {
        const savedName = localStorage.getItem(userNameStorageKey)?.trim();
        if (!active) return;
        if (savedName) setUserName(savedName);
        else setShowNamePrompt(true);
      } catch (storageError) {
        if (!active) return;
        setSettingsError(
          storageError instanceof Error
            ? `Could not read your profile: ${storageError.message}`
            : "Could not read your profile.",
        );
        setShowNamePrompt(true);
      }
    }

    void loadUserName();
    return () => {
      active = false;
    };
  }, []);

  const fetchOverview = useCallback(
    () => requestGraphQL<OverviewData>(overviewQuery),
    [],
  );

  const loadOverview = useCallback(async () => {
    try {
      const data = await fetchOverview();
      setTransactions(data.transactions);
      setSummary(data.summary);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load your transactions.");
    } finally {
      setLoading(false);
    }
  }, [fetchOverview]);

  useEffect(() => {
    let active = true;
    fetchOverview()
      .then((data) => {
        if (!active) return;
        setTransactions(data.transactions);
        setSummary(data.summary);
        setError("");
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : "Could not load your transactions.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [fetchOverview]);

  const dateFilteredTransactions = useMemo(
    () => transactions.filter((transaction) =>
      transactionMatchesDateRange(transaction, createdDateRange.start, createdDateRange.end),
    ),
    [transactions, createdDateRange],
  );

  function saveUserName(name: string) {
    const nextName = name.trim() || defaultUserName;
    try {
      localStorage.setItem(userNameStorageKey, nextName);
      setUserName(nextName);
      setShowNamePrompt(false);
      setSettingsError("");
    } catch (storageError) {
      setSettingsError(
        storageError instanceof Error
          ? `Could not save your name: ${storageError.message}`
          : "Could not save your name.",
      );
    }
  }

  function changeCurrency(nextCurrency: CurrencyCode) {
    try {
      localStorage.setItem(currencyStorageKey, nextCurrency);
      setCurrencyCode(nextCurrency);
      setSettingsError("");
    } catch (storageError) {
      setSettingsError(
        storageError instanceof Error
          ? `Could not save your currency preference: ${storageError.message}`
          : "Could not save your currency preference.",
      );
    }
  }

  function changeTheme(nextTheme: ThemePreference) {
    try {
      localStorage.setItem(themeStorageKey, nextTheme);
      setTheme(nextTheme);
      setSettingsError("");
    } catch (storageError) {
      setSettingsError(
        storageError instanceof Error
          ? `Could not save your theme preference: ${storageError.message}`
          : "Could not save your theme preference.",
      );
    }
  }

  async function saveTransaction(input: TransactionInput) {
    if (editingTransaction) {
      await requestGraphQL<{ updateTransaction: Transaction }>(
        `mutation UpdateTransaction($input: UpdateTransactionInput!) {
          updateTransaction(input: $input) { id title merchant amount category kind date createdAt note }
        }`,
        { input: { id: editingTransaction.id, ...input } },
      );
    } else {
      await requestGraphQL<{ createTransaction: Transaction }>(
        `mutation CreateTransaction($input: CreateTransactionInput!) {
          createTransaction(input: $input) { id title merchant amount category kind date createdAt note }
        }`,
        { input },
      );
    }
    await loadOverview();
  }

  function openCreateTransaction() {
    setEditingTransaction(null);
    setShowTransactionModal(true);
  }

  function openEditTransaction(transaction: Transaction) {
    setEditingTransaction(transaction);
    setShowTransactionModal(true);
  }

  function closeTransactionModal() {
    setShowTransactionModal(false);
    setEditingTransaction(null);
  }

  async function deleteTransaction(id: string) {
    const previous = transactions;
    setTransactions((current) => current.filter((transaction) => transaction.id !== id));
    try {
      await requestGraphQL<{ deleteTransaction: boolean }>(
        "mutation DeleteTransaction($id: ID!) { deleteTransaction(id: $id) }",
        { id },
      );
      await loadOverview();
    } catch (deleteError) {
      setTransactions(previous);
      setError(deleteError instanceof Error ? deleteError.message : "Could not delete this transaction.");
    }
  }

  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(new Date());
  const dateRangeLabel = createdDateRange.start && createdDateRange.end
    ? `${formatRangeDate(createdDateRange.start)} – ${formatRangeDate(createdDateRange.end)}`
    : createdDateRange.start
      ? `From ${formatRangeDate(createdDateRange.start)}`
      : createdDateRange.end
        ? `Through ${formatRangeDate(createdDateRange.end)}`
        : monthLabel;

  const monthlyTransactions = transactions.filter((transaction) => {
    const date = new Date(transaction.date);
    const now = new Date();
    return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
  });
  const monthlyExpenses = monthlyTransactions
    .filter((transaction) => transaction.kind === "EXPENSE")
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const monthlyIncome = monthlyTransactions
    .filter((transaction) => transaction.kind === "INCOME")
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  return (
    <div className="min-h-screen lg:flex">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        mobileOpen={mobileOpen}
        closeMobile={() => setMobileOpen(false)}
        userName={userName}
      />
      <main className="min-w-0 flex-1">
        <DashboardHeader
          activePage={activePage}
          dateRangeLabel={dateRangeLabel}
          showDateFilter={showDateFilter}
          showPreferences={showSettings}
          onOpenNavigation={() => setMobileOpen(true)}
          onOpenDateFilter={() => setShowDateFilter(true)}
          onOpenPreferences={() => setShowSettings(true)}
          onAddTransaction={openCreateTransaction}
        />

        <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-7 sm:px-8 lg:px-10 lg:pt-9">
          {activePage === "Overview" ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <Greeting userName={userName} />
                <p className="pb-1 text-[11px] text-[#99a39d]">Here&apos;s what&apos;s happening with your finances.</p>
              </div>

              {error && (
                <div role="alert" className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-[#f0d7d2] bg-[#fff5f2] px-4 py-3 text-[12px] text-[#a75e53]">
                  <span>{error}. Start the database with <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[11px]">npm run db:setup</code>.</span>
                  <button onClick={() => void loadOverview()} className="shrink-0 font-medium underline">Try again</button>
                </div>
              )}

              {loading ? (
                <div className="flex min-h-[360px] items-center justify-center text-[#6b9b7d]">
                  <LoaderCircle className="animate-spin" size={25} />
                </div>
              ) : (
                <>
                  <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <SummaryCard
                      label="Total balance"
                      value={formatCurrency(summary.balance, currencyCode)}
                      icon={<Wallet size={16} />}
                      accent="green"
                      caption="Income minus expenses"
                    />
                    <SummaryCard
                      label="Income this month"
                      value={formatCurrency(monthlyIncome, currencyCode)}
                      icon={<ArrowDownLeft size={16} />}
                      accent="green"
                      caption="Money coming your way"
                    />
                    <SummaryCard
                      label="Spent this month"
                      value={formatCurrency(monthlyExpenses, currencyCode)}
                      icon={<ArrowUpRight size={16} />}
                      accent="peach"
                      caption="Every little bit adds up"
                    />
                    <SummaryCard
                      label="Savings rate"
                      value={`${Math.max(0, Math.round(summary.savingsRate * 100))}%`}
                      icon={<TrendingUp size={16} />}
                      accent="lavender"
                      caption="Of your total income saved"
                    />
                  </div>

                  <div className="mt-5 grid gap-5 xl:grid-cols-[1.65fr_1fr]">
                    <CashFlowChart transactions={transactions} currencyCode={currencyCode} />
                    <SpendingBreakdown transactions={transactions} currencyCode={currencyCode} />
                  </div>

                  <div className="mt-5">
                    <TransactionTable
                      transactions={dateFilteredTransactions}
                      onDelete={deleteTransaction}
                      onEdit={openEditTransaction}
                      onViewAll={() => setActivePage("Transactions")}
                      compact
                      currencyCode={currencyCode}
                    />
                  </div>
                </>
              )}
            </>
          ) : (
            <TransactionsView
              transactions={dateFilteredTransactions}
              totalCount={transactions.length}
              currencyCode={currencyCode}
              onDelete={deleteTransaction}
              onEdit={openEditTransaction}
            />
          )}

          <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-[#e9ede9] pt-4 text-[10px] text-[#a1aaa5]">
            <span>Made for a little more peace of mind.</span>
            <span className="flex items-center gap-1.5"><Check size={12} className="text-[#66a07b]" /> Your data stays yours</span>
          </footer>
        </div>
      </main>

      {showSettings && (
        <SettingsModal
          currencyCode={currencyCode}
          theme={theme}
          userName={userName}
          error={settingsError}
          onCurrencyChange={changeCurrency}
          onThemeChange={changeTheme}
          onSaveUserName={saveUserName}
          onClose={() => setShowSettings(false)}
        />
      )}
      {showDateFilter && (
        <DateRangeModal
          startDate={createdDateRange.start}
          endDate={createdDateRange.end}
          onApply={(start, end) => {
            setCreatedDateRange({ start, end });
            setShowDateFilter(false);
          }}
          onClose={() => setShowDateFilter(false)}
        />
      )}
      {showNamePrompt && (
        <NamePromptModal
          error={settingsError}
          onSave={saveUserName}
          onSkip={() => saveUserName(defaultUserName)}
        />
      )}
      {showTransactionModal && (
        <TransactionModal
          key={editingTransaction?.id ?? "new"}
          onClose={closeTransactionModal}
          onSubmit={saveTransaction}
          currencyCode={currencyCode}
          transaction={editingTransaction ?? undefined}
        />
      )}
    </div>
  );
}
