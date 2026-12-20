"use client";

import { MoreHorizontal } from "lucide-react";
import { categoryStyle, type CurrencyCode, type Transaction } from "./types";
import { formatCurrency } from "./utils";

export function SpendingBreakdown({
  transactions,
  currencyCode,
}: {
  transactions: Transaction[];
  currencyCode: CurrencyCode;
}) {
  const currentMonth = new Date();
  const categoryTotals = transactions
    .filter((transaction) => {
      const date = new Date(transaction.date);
      return (
        transaction.kind === "EXPENSE" &&
        date.getFullYear() === currentMonth.getFullYear() &&
        date.getMonth() === currentMonth.getMonth()
      );
    })
    .reduce<Record<string, number>>((totals, transaction) => {
      totals[transaction.category] = (totals[transaction.category] ?? 0) + transaction.amount;
      return totals;
    }, {});
  const items = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const total = items.reduce((sum, [, value]) => sum + value, 0);
  const colors = ["#6eaa88", "#9a91c4", "#e0a57e", "#71a6a2"];

  return (
    <section className="rounded-xl border border-[#edf0ed] bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-[14px] font-semibold">Spending breakdown</h2>
          <p className="mt-1 text-[11px] text-[#929c96]">By category this month</p>
        </div>
        <button aria-label="More spending options" className="text-[#9aa39e]"><MoreHorizontal size={18} /></button>
      </div>
      {items.length > 0 ? (
        <>
          <div className="mt-6 flex h-2.5 overflow-hidden rounded-full bg-[#f0f2f0]">
            {items.map(([category, value], index) => (
              <div
                key={category}
                title={`${category}: ${formatCurrency(value, currencyCode)}`}
                style={{ width: `${(value / total) * 100}%`, backgroundColor: colors[index] }}
              />
            ))}
          </div>
          <div className="mt-6 space-y-4">
            {items.map(([category, value], index) => {
              const style = categoryStyle[category] ?? categoryStyle.Other;
              const Icon = style.icon;
              return (
                <div key={category} className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ background: style.background, color: style.color }}>
                    <Icon size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2 text-[11px]">
                      <span className="truncate font-medium text-[#59655f]">{category}</span>
                      <span className="font-medium text-[#39463f]">{formatCurrency(value, currencyCode)}</span>
                    </div>
                    <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#f0f2f0]">
                      <div className="h-full rounded-full" style={{ width: `${(value / total) * 100}%`, backgroundColor: colors[index] }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="flex h-[155px] items-center justify-center text-center text-[12px] text-[#99a29d]">
          No spending recorded this month yet.
        </div>
      )}
    </section>
  );
}
