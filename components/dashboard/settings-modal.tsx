"use client";

import { useState } from "react";
import { X } from "lucide-react";
import {
  currencyOptions,
  defaultUserName,
  isCurrencyCode,
  type CurrencyCode,
  type ThemePreference,
} from "./types";

export function SettingsModal({
  currencyCode,
  theme,
  userName,
  error,
  onCurrencyChange,
  onThemeChange,
  onSaveUserName,
  onClose,
}: {
  currencyCode: CurrencyCode;
  theme: ThemePreference;
  userName: string;
  error: string;
  onCurrencyChange: (currencyCode: CurrencyCode) => void;
  onThemeChange: (theme: ThemePreference) => void;
  onSaveUserName: (userName: string) => void;
  onClose: () => void;
}) {
  const [nameInput, setNameInput] = useState(userName === defaultUserName ? "" : userName);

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
        aria-labelledby="settings-title"
        className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-[0_24px_80px_rgba(27,45,34,0.2)] sm:p-7"
      >
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[1px] text-[#78a18b]">Personalize Pennywise</p>
            <h2 id="settings-title" className="mt-1.5 text-[20px] font-semibold tracking-[-0.5px]">Preferences</h2>
          </div>
          <button aria-label="Close settings" onClick={onClose} className="rounded-lg p-2 text-[#929c96] hover:bg-[#f4f6f4]">
            <X size={18} />
          </button>
        </div>
        <div className="mt-6">
          <label htmlFor="settings-display-name" className="mb-1.5 block text-[11px] font-medium text-[#65716a]">Display name</label>
          <div className="flex gap-2">
            <input
              id="settings-display-name"
              value={nameInput}
              onChange={(event) => setNameInput(event.target.value)}
              maxLength={60}
              placeholder="username"
              className="h-10 min-w-0 flex-1 rounded-lg border border-[#e7ebe7] px-3 text-[12px] outline-none placeholder:text-[#b2bbb5] focus:border-[#83b69a]"
            />
            <button type="button" onClick={() => onSaveUserName(nameInput)} className="h-10 rounded-lg border border-[#e7ebe7] px-3 text-[11px] font-medium text-[#68746d] hover:bg-[#f8f9f8]">
              Save name
            </button>
          </div>
        </div>
        <label className="mt-4 block">
          <span className="mb-1.5 block text-[11px] font-medium text-[#65716a]">Display currency</span>
          <select
            value={currencyCode}
            onChange={(event) => {
              if (isCurrencyCode(event.target.value)) onCurrencyChange(event.target.value);
            }}
            className="h-10 w-full rounded-lg border border-[#e7ebe7] bg-white px-3 text-[12px] text-[#56625b] outline-none focus:border-[#83b69a]"
          >
            {currencyOptions.map((option) => (
              <option key={option.code} value={option.code}>
                {option.name} ({option.code})
              </option>
            ))}
          </select>
        </label>
        <label className="mt-4 block">
          <span className="mb-1.5 block text-[11px] font-medium text-[#65716a]">Theme</span>
          <select
            value={theme}
            onChange={(event) => {
              if (event.target.value === "light" || event.target.value === "dark") {
                onThemeChange(event.target.value);
              }
            }}
            className="h-10 w-full rounded-lg border border-[#e7ebe7] bg-white px-3 text-[12px] text-[#56625b] outline-none focus:border-[#83b69a]"
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
        <p className="mt-3 text-[11px] leading-relaxed text-[#929c96]">
          This changes how amounts are displayed, not the stored values or their exchange rate.
        </p>
        {error && <p role="alert" className="mt-3 text-[11px] text-[#b85e54]">{error}</p>}
        <button onClick={onClose} className="mt-6 h-10 w-full rounded-lg bg-[#378466] text-[12px] font-medium text-white transition hover:bg-[#2c7256]">
          Done
        </button>
      </section>
    </div>
  );
}
