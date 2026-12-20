"use client";

import { ArrowRight, Pencil, Trash2, Wallet } from "lucide-react";
import { categoryStyle, type CurrencyCode, type Transaction } from "./types";
import { formatCurrency, formatDate } from "./utils";

export function TransactionTable({
  transactions,
  onDelete,
  onEdit,
  onViewAll,
  compact = false,
  currencyCode,
}: {
  transactions: Transaction[];
  onDelete: (id: string) => void;
  onEdit: (transaction: Transaction) => void;
  onViewAll?: () => void;
  compact?: boolean;
  currencyCode: CurrencyCode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#edf0ed] bg-white">
      <div className="flex items-center justify-between gap-3 px-5 py-5 sm:px-6">
        <div>
          <h2 className="text-[14px] font-semibold">Recent transactions</h2>
          <p className="mt-1 text-[11px] text-[#929c96]">A little activity goes a long way</p>
        </div>
        {onViewAll && (
          <button onClick={onViewAll} className="flex items-center gap-1 text-[11px] font-medium text-[#418568] hover:text-[#27694f]">
            View all <ArrowRight size={13} />
          </button>
        )}
      </div>
      {transactions.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[590px] text-left">
            <thead>
              <tr className="border-y border-[#f0f2f0] bg-[#fbfcfb] text-[10px] font-medium uppercase tracking-[0.7px] text-[#a0a9a4]">
                <th className="px-5 py-3 font-medium sm:px-6">Transaction</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-5 py-3 text-right font-medium sm:px-6">Amount</th>
                <th className="w-20 py-3" />
              </tr>
            </thead>
            <tbody>
              {transactions.slice(0, compact ? 5 : undefined).map((transaction) => {
                const style = categoryStyle[transaction.category] ?? categoryStyle.Other;
                const Icon = style.icon;
                return (
                  <tr key={transaction.id} className="transaction-row border-b border-[#f2f3f2] last:border-0">
                    <td className="px-5 py-3.5 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px]" style={{ background: style.background, color: style.color }}>
                          <Icon size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-[12px] font-medium text-[#344139]">{transaction.title}</p>
                          <p className="mt-0.5 truncate text-[10px] text-[#9aa39e]">{transaction.merchant}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-[11px] text-[#75817a]">{transaction.category}</td>
                    <td className="px-4 py-3.5 text-[11px] text-[#89948e]">{formatDate(transaction.date)}</td>
                    <td className={`px-5 py-3.5 text-right text-[12px] font-semibold sm:px-6 ${transaction.kind === "INCOME" ? "text-[#4c9270]" : "text-[#39443e]"}`}>
                      {transaction.kind === "INCOME" ? "+" : "−"}{formatCurrency(transaction.amount, currencyCode)}
                    </td>
                    <td className="pr-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          aria-label={`Edit ${transaction.title}`}
                          onClick={() => onEdit(transaction)}
                          className="delete-transaction rounded-md p-1.5 text-[#8b9690] opacity-100 transition hover:bg-[#edf5ef] hover:text-[#397d5e] sm:opacity-0"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          aria-label={`Delete ${transaction.title}`}
                          onClick={() => onDelete(transaction.id)}
                          className="delete-transaction rounded-md p-1.5 text-[#b2bbb5] opacity-100 transition hover:bg-[#fff0ef] hover:text-[#bf6961] sm:opacity-0"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="px-6 py-14 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#eff5f0] text-[#5b9976]"><Wallet size={19} /></div>
          <p className="mt-3 text-[13px] font-medium">Your story starts here</p>
          <p className="mt-1 text-[11px] text-[#929c96]">Add a transaction to see how your money moves.</p>
        </div>
      )}
    </section>
  );
}
