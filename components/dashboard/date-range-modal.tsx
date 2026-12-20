"use client";

import { useState, type FormEvent } from "react";
import { X } from "lucide-react";

export function DateRangeModal({
  startDate,
  endDate,
  onApply,
  onClose,
}: {
  startDate: string;
  endDate: string;
  onApply: (startDate: string, endDate: string) => void;
  onClose: () => void;
}) {
  const [start, setStart] = useState(startDate);
  const [end, setEnd] = useState(endDate);
  const invalidRange = Boolean(start && end && start > end);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!invalidRange) onApply(start, end);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f2c25]/35 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="date-range-title"
        className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(27,45,34,0.2)] sm:p-7"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[1px] text-[#78a18b]">Transaction filter</p>
            <h2 id="date-range-title" className="mt-1.5 text-[20px] font-semibold tracking-[-0.5px]">Created date range</h2>
          </div>
          <button aria-label="Close date filter" onClick={onClose} className="rounded-lg p-2 text-[#929c96] hover:bg-[#f4f6f4]">
            <X size={18} />
          </button>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-[#929c96]">
          Show transactions added during the selected dates. This uses when an entry was created, not its transaction date.
        </p>
        <form onSubmit={submit} className="mt-5">
          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className="mb-1.5 block text-[11px] font-medium text-[#65716a]">From</span>
              <input
                type="date"
                aria-label="Start date"
                value={start}
                onChange={(event) => setStart(event.target.value)}
                className="h-10 w-full rounded-lg border border-[#e7ebe7] px-2 text-[11px] text-[#56625b] outline-none focus:border-[#83b69a]"
              />
            </label>
            <label>
              <span className="mb-1.5 block text-[11px] font-medium text-[#65716a]">Through</span>
              <input
                type="date"
                aria-label="End date"
                value={end}
                onChange={(event) => setEnd(event.target.value)}
                className="h-10 w-full rounded-lg border border-[#e7ebe7] px-2 text-[11px] text-[#56625b] outline-none focus:border-[#83b69a]"
              />
            </label>
          </div>
          {invalidRange && (
            <p role="alert" className="mt-3 text-[11px] text-[#b85e54]">The start date must be on or before the end date.</p>
          )}
          <div className="mt-6 flex items-center justify-between gap-3">
            <button type="button" onClick={() => onApply("", "")} className="text-[11px] font-medium text-[#718078] hover:text-[#397d5e]">
              Clear dates
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="h-10 rounded-lg border border-[#e7ebe7] px-3 text-[11px] font-medium text-[#68746d] hover:bg-[#f8f9f8]">
                Cancel
              </button>
              <button type="submit" disabled={invalidRange} className="h-10 rounded-lg bg-[#378466] px-4 text-[11px] font-medium text-white transition hover:bg-[#2c7256] disabled:opacity-50">
                Apply
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
