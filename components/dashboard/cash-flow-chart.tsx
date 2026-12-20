"use client";

import { useMemo } from "react";
import { formatCurrency } from "./utils";
import type { CurrencyCode, Transaction } from "./types";

export function CashFlowChart({
  transactions,
  currencyCode,
}: {
  transactions: Transaction[];
  currencyCode: CurrencyCode;
}) {
  const months = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
      return {
        date,
        label: new Intl.DateTimeFormat("en-US", { month: "short" }).format(date),
      };
    });
  }, []);

  const totals = months.map(({ date }) => {
    const monthTransactions = transactions.filter((transaction) => {
      const transactionDate = new Date(transaction.date);
      return transactionDate.getFullYear() === date.getFullYear() && transactionDate.getMonth() === date.getMonth();
    });
    return {
      income: monthTransactions
        .filter((transaction) => transaction.kind === "INCOME")
        .reduce((sum, transaction) => sum + transaction.amount, 0),
      expenses: monthTransactions
        .filter((transaction) => transaction.kind === "EXPENSE")
        .reduce((sum, transaction) => sum + transaction.amount, 0),
    };
  });
  const maxValue = Math.max(100, ...totals.flatMap((total) => [total.income, total.expenses]));

  return (
    <section className="rounded-xl border border-[#edf0ed] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[14px] font-semibold">Cash flow</h2>
          <p className="mt-1 text-[11px] text-[#929c96]">Income and spending over the last 6 months</p>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-[#7d8983]">
          <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#71b18f]" /> Income</span>
          <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#eac4a9]" /> Expenses</span>
        </div>
      </div>
      <div className="mt-7 flex h-[168px] items-end justify-between gap-2 border-b border-[#edf0ed] px-1 sm:gap-5 sm:px-4">
        {months.map(({ label }, index) => (
          <div key={`${label}-${index}`} className="flex h-full flex-1 flex-col items-center justify-end">
            <div className="flex h-[138px] w-full items-end justify-center gap-1.5 sm:gap-2">
              <div
                title={`Income: ${formatCurrency(totals[index].income, currencyCode)}`}
                className="w-[13px] max-w-[25px] flex-1 rounded-t-[4px] bg-[#75b392] transition-all hover:bg-[#5d9f7c]"
                style={{ height: `${Math.max(4, (totals[index].income / maxValue) * 100)}%` }}
              />
              <div
                title={`Expenses: ${formatCurrency(totals[index].expenses, currencyCode)}`}
                className="w-[13px] max-w-[25px] flex-1 rounded-t-[4px] bg-[#edc8af] transition-all hover:bg-[#dfa985]"
                style={{ height: `${Math.max(4, (totals[index].expenses / maxValue) * 100)}%` }}
              />
            </div>
            <span className="mt-3 text-[10px] text-[#9aa39e]">{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
