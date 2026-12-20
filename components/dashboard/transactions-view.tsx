"use client";

import { useMemo, useState } from "react";
import { Filter, Search } from "lucide-react";
import { TransactionTable } from "./transaction-table";
import type { CurrencyCode, Transaction } from "./types";

export function TransactionsView({
  transactions,
  totalCount,
  currencyCode,
  onDelete,
  onEdit,
}: {
  transactions: Transaction[];
  totalCount: number;
  currencyCode: CurrencyCode;
  onDelete: (id: string) => void;
  onEdit: (transaction: Transaction) => void;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      const matchesSearch = `${transaction.title} ${transaction.merchant} ${transaction.category}`
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchesFilter = filter === "All" || transaction.kind === filter.toUpperCase();
      return matchesSearch && matchesFilter;
    });
  }, [transactions, search, filter]);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[13px] text-[#8a9690]">All your money movements in one place</p>
          <h1 className="mt-1 text-[25px] font-semibold tracking-[-0.8px]">Transactions</h1>
        </div>
        <p className="text-[11px] text-[#929c96]">
          Showing {filteredTransactions.length} of {totalCount} transactions
        </p>
      </div>
      <section className="mt-7 overflow-hidden rounded-xl border border-[#edf0ed] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0ed] p-4 sm:px-5">
          <div className="relative min-w-[190px] flex-1 sm:max-w-[300px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a0aaa4]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search transactions..."
              className="h-9 w-full rounded-lg border border-[#e9ede9] pl-9 pr-3 text-[11px] outline-none placeholder:text-[#aab2ad] focus:border-[#83b69a]"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <Filter size={14} className="mr-1 text-[#9aa39e]" />
            {["All", "Expense", "Income"].map((item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-md px-2.5 py-2 text-[10px] font-medium transition ${filter === item ? "bg-[#eaf4ed] text-[#397d5e]" : "text-[#89948e] hover:bg-[#f5f7f5]"}`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <TransactionTable
          transactions={filteredTransactions}
          onDelete={onDelete}
          onEdit={onEdit}
          currencyCode={currencyCode}
        />
      </section>
    </>
  );
}
