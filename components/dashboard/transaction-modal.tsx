"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  LoaderCircle,
  Plus,
  X,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { categories, type CurrencyCode, type Transaction, type TransactionInput } from "./types";
import { getCurrencySymbol } from "./utils";

export function TransactionModal({
  onClose,
  onSubmit,
  currencyCode,
  transaction,
}: {
  onClose: () => void;
  onSubmit: (input: TransactionInput) => Promise<void>;
  currencyCode: CurrencyCode;
  transaction?: Transaction;
}) {
  const [kind, setKind] = useState<"EXPENSE" | "INCOME">(transaction?.kind ?? "EXPENSE");
  const [category, setCategory] = useState(transaction?.category ?? "Food & dining");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const formData = new FormData(event.currentTarget);
    const input: TransactionInput = {
      title: String(formData.get("title")).trim(),
      merchant: String(formData.get("merchant")).trim(),
      amount: Number(formData.get("amount")),
      category,
      kind,
      date: new Date(`${String(formData.get("date"))}T12:00:00`).toISOString(),
      note: String(formData.get("note") ?? "").trim(),
    };
    try {
      await onSubmit(input);
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Could not save this transaction.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f2c25]/35 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[460px] rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(27,45,34,0.2)] sm:p-7">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[1px] text-[#78a18b]">Your money, your way</p>
            <h2 className="mt-1.5 text-[20px] font-semibold tracking-[-0.5px]">
              {transaction ? "Edit transaction" : "Add a transaction"}
            </h2>
          </div>
          <button aria-label="Close dialog" onClick={onClose} className="rounded-lg p-2 text-[#929c96] hover:bg-[#f4f6f4]">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="grid grid-cols-2 rounded-lg bg-[#f3f5f3] p-1">
            {(["EXPENSE", "INCOME"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setKind(type);
                  setCategory(type === "INCOME" ? "Income" : "Food & dining");
                }}
                className={`flex h-9 items-center justify-center gap-2 rounded-md text-[12px] font-medium transition ${kind === type ? "bg-white text-[#397d5e] shadow-sm" : "text-[#89948e]"}`}
              >
                {type === "EXPENSE" ? <ArrowDownRight size={15} /> : <ArrowUpRight size={15} />}
                {type === "EXPENSE" ? "Expense" : "Income"}
              </button>
            ))}
          </div>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-[#65716a]">Description</span>
            <input name="title" required maxLength={80} defaultValue={transaction?.title} placeholder="e.g. Weekly groceries" className="h-10 w-full rounded-lg border border-[#e7ebe7] px-3 text-[12px] outline-none transition placeholder:text-[#b2bbb5] focus:border-[#83b69a]" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className="mb-1.5 block text-[11px] font-medium text-[#65716a]">Amount</span>
              <div className="flex h-10 items-center rounded-lg border border-[#e7ebe7] px-3 focus-within:border-[#83b69a]">
                <span className="text-[12px] text-[#9aa39e]">{getCurrencySymbol(currencyCode)}</span>
                <input name="amount" type="number" min="0.01" step="0.01" required defaultValue={transaction?.amount} placeholder="0.00" className="w-full pl-1.5 text-[12px] outline-none placeholder:text-[#b2bbb5]" />
              </div>
            </label>
            <label>
              <span className="mb-1.5 block text-[11px] font-medium text-[#65716a]">Category</span>
              <select name="category" value={category} onChange={(event) => setCategory(event.target.value)} className="h-10 w-full rounded-lg border border-[#e7ebe7] bg-white px-3 text-[12px] text-[#56625b] outline-none focus:border-[#83b69a]">
                {categories.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className="mb-1.5 block text-[11px] font-medium text-[#65716a]">Merchant / source</span>
              <input name="merchant" required maxLength={80} defaultValue={transaction?.merchant} placeholder="e.g. Local market" className="h-10 w-full rounded-lg border border-[#e7ebe7] px-3 text-[12px] outline-none placeholder:text-[#b2bbb5] focus:border-[#83b69a]" />
            </label>
            <label>
              <span className="mb-1.5 block text-[11px] font-medium text-[#65716a]">Date</span>
              <input name="date" type="date" required defaultValue={transaction ? new Date(transaction.date).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)} className="h-10 w-full rounded-lg border border-[#e7ebe7] px-3 text-[11px] text-[#56625b] outline-none focus:border-[#83b69a]" />
            </label>
          </div>
          <label className="block">
            <span className="mb-1.5 block text-[11px] font-medium text-[#65716a]">Note <span className="font-normal text-[#aab2ad]">(optional)</span></span>
            <input name="note" maxLength={180} defaultValue={transaction?.note} placeholder="Add a little context..." className="h-10 w-full rounded-lg border border-[#e7ebe7] px-3 text-[12px] outline-none placeholder:text-[#b2bbb5] focus:border-[#83b69a]" />
          </label>
          {error && <p role="alert" className="rounded-lg bg-[#fff1ef] px-3 py-2 text-[11px] text-[#b85e54]">{error}</p>}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="h-10 flex-1 rounded-lg border border-[#e7ebe7] text-[12px] font-medium text-[#68746d] hover:bg-[#f8f9f8]">Cancel</button>
            <button disabled={saving} className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#378466] text-[12px] font-medium text-white transition hover:bg-[#2c7256] disabled:opacity-60">
              {saving ? <LoaderCircle className="animate-spin" size={15} /> : <Plus size={15} />}
              {saving ? "Saving..." : transaction ? "Save changes" : "Save transaction"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
