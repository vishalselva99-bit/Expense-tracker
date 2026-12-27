"use client";

import Link from "next/link";
import { ArrowLeft, ArrowLeftRight, ArrowRight, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const RATES_URL = "https://api.frankfurter.dev/v2/rates?base=INR";
const RATES_CACHE_KEY = "pennywise.exchange-rates.frankfurter.v1";
const RATES_CACHE_TTL_MS = 60 * 60 * 1000;
const currencyNames = new Intl.DisplayNames(["en"], { type: "currency" });

type ExchangeRates = {
  base_code: "INR";
  checked_at_unix: number;
  rates: Record<string, number>;
};

type RateQuote = {
  base: "INR";
  date: string;
  quote: string;
  rate: number;
};

function isRateQuote(value: unknown): value is RateQuote {
  if (typeof value !== "object" || value === null) return false;

  const quote = value as Record<string, unknown>;
  return (
    quote.base === "INR" &&
    typeof quote.date === "string" &&
    Number.isFinite(Date.parse(quote.date)) &&
    typeof quote.quote === "string" &&
    typeof quote.rate === "number" &&
    Number.isFinite(quote.rate) &&
    quote.rate > 0
  );
}

function isExchangeRates(value: unknown): value is ExchangeRates {
  if (typeof value !== "object" || value === null) return false;

  const response = value as Record<string, unknown>;
  const rates = response.rates;
  if (
    response.base_code !== "INR" ||
    typeof response.checked_at_unix !== "number" ||
    !Number.isFinite(response.checked_at_unix) ||
    typeof rates !== "object" ||
    rates === null ||
    Array.isArray(rates) ||
    (rates as Record<string, unknown>).INR !== 1
  ) {
    return false;
  }

  return Object.entries(rates).every(
    ([code, rate]) =>
      /^[A-Z]{3}$/.test(code) &&
      currencyNames.of(code) !== code &&
      typeof rate === "number" &&
      Number.isFinite(rate) &&
      rate > 0,
  );
}

function parseRateQuotes(value: unknown): ExchangeRates | null {
  if (!Array.isArray(value) || value.length === 0 || !value.every(isRateQuote)) {
    return null;
  }

  const rates: Record<string, number> = { INR: 1 };
  for (const { quote, rate } of value) {
    if (/^[A-Z]{3}$/.test(quote) && currencyNames.of(quote) !== quote) {
      rates[quote] = rate;
    }
  }

  if (Object.keys(rates).length < 2) return null;
  return {
    base_code: "INR",
    checked_at_unix: Date.now() / 1000,
    rates,
  };
}

function readCachedRates(): ExchangeRates | null {
  const saved = localStorage.getItem(RATES_CACHE_KEY);
  if (saved === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(saved);
  } catch {
    localStorage.removeItem(RATES_CACHE_KEY);
    return null;
  }

  if (!isExchangeRates(parsed)) {
    localStorage.removeItem(RATES_CACHE_KEY);
    return null;
  }

  return parsed;
}

function formatCurrency(amount: number, currencyCode: string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currencyCode,
    maximumFractionDigits: 2,
  }).format(amount);
}

function currencyLabel(code: string) {
  return `${code} — ${currencyNames.of(code) ?? code}`;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "An unknown error occurred.";
}

export default function CurrencyConverterPage() {
  const [amount, setAmount] = useState("1000");
  const [fromCurrency, setFromCurrency] = useState("INR");
  const [toCurrency, setToCurrency] = useState("USD");
  const [rates, setRates] = useState<ExchangeRates | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadRates() {
      setIsLoading(true);
      setError("");

      let cachedRates: ExchangeRates | null = null;
      let cacheNotice = "";
      try {
        cachedRates = readCachedRates();
      } catch (storageError) {
        cacheNotice = `Could not read cached exchange rates: ${errorMessage(storageError)}`;
      }

      if (
        cachedRates &&
        cachedRates.checked_at_unix * 1000 + RATES_CACHE_TTL_MS > Date.now()
      ) {
        if (active) {
          setRates(cachedRates);
          setNotice(cacheNotice);
          setIsLoading(false);
        }
        return;
      }

      try {
        const response = await fetch(RATES_URL);
        if (!response.ok) {
          throw new Error(`The rate service returned HTTP ${response.status}.`);
        }

        const payload = parseRateQuotes(await response.json());
        if (!payload) {
          throw new Error("The rate service returned invalid exchange-rate data.");
        }

        if (!active) return;
        setRates(payload);
        setNotice(cacheNotice);
        try {
          localStorage.setItem(RATES_CACHE_KEY, JSON.stringify(payload));
        } catch (storageError) {
          setNotice(
            `Rates loaded, but could not be cached: ${errorMessage(storageError)}`,
          );
        }
      } catch (rateError) {
        if (!active) return;
        if (cachedRates) {
          setRates(cachedRates);
          setNotice(
            `Live refresh failed (${errorMessage(rateError)}). Showing rates checked ${new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(cachedRates.checked_at_unix * 1000))}.`,
          );
        } else {
          setError(`Could not load exchange rates: ${errorMessage(rateError)}`);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadRates();
    return () => {
      active = false;
    };
  }, [retryCount]);

  const currencies = useMemo(
    () => (rates ? Object.keys(rates.rates).sort() : []),
    [rates],
  );
  const fromRate = rates?.rates[fromCurrency];
  const toRate = rates?.rates[toCurrency];
  const exchangeRate =
    fromRate && toRate ? toRate / fromRate : null;
  const parsedAmount = Number(amount);
  const isAmountValid =
    amount.trim() !== "" &&
    Number.isFinite(parsedAmount) &&
    parsedAmount >= 0;
  const convertedAmount =
    exchangeRate !== null && isAmountValid
      ? parsedAmount * exchangeRate
      : null;
  const isConversionValid =
    convertedAmount !== null && Number.isFinite(convertedAmount);
  const rateUpdatedAt = rates
    ? new Intl.DateTimeFormat("en", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(rates.checked_at_unix * 1000))
    : "";

  function swapCurrencies() {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  }

  return (
    <main className="finance-tool-page min-h-screen bg-[#f7f8f6] text-[#202b27]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <Link
          href="/"
          className="flex items-center gap-2 text-[12px] font-medium text-[#76817b] transition hover:text-[#35866b]"
        >
          <ArrowLeft size={16} />
          All tools
        </Link>
        <Link
          href="/expense"
          className="text-[11px] font-semibold text-[#47836a] transition hover:text-[#27694f]"
        >
          Expense tracker <ArrowRight size={14} className="ml-1 inline" />
        </Link>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-5 sm:px-8 sm:pb-20 sm:pt-10 lg:px-10">
        <div className="max-w-2xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eaf4ed] text-[#408467]">
            <ArrowLeftRight size={20} />
          </span>
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[1.3px] text-[#47836a]">
            Currency tools
          </p>
          <h1 className="mt-2 text-[34px] font-semibold tracking-[-1.4px] sm:text-[42px]">
            Currency converter
          </h1>
          <p className="mt-3 text-[13px] leading-6 text-[#76817b]">
            Convert INR, USD, EUR, and other supported currencies using daily exchange rates.
          </p>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_0.9fr]">
          <section className="rounded-2xl border border-[#edf0ed] bg-white p-5 sm:p-7">
            <h2 className="text-[15px] font-semibold">Conversion details</h2>
            <p className="mt-1 text-[11px] text-[#929c96]">
              Select currencies and enter an amount to convert.
            </p>

            <label className="mt-6 block">
              <span className="mb-2 block text-[11px] font-medium text-[#65716a]">
                Amount
              </span>
              <input
                aria-label="Amount to convert"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className="h-12 w-full rounded-lg border border-[#e7ebe7] bg-transparent px-3 text-[14px] outline-none focus:border-[#83b69a]"
              />
            </label>

            <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-end gap-2 sm:gap-3">
              <label className="min-w-0">
                <span className="mb-2 block text-[11px] font-medium text-[#65716a]">
                  From
                </span>
                <select
                  aria-label="From currency"
                  value={fromCurrency}
                  disabled={isLoading || !rates}
                  onChange={(event) => setFromCurrency(event.target.value)}
                  className="h-11 w-full min-w-0 rounded-lg border border-[#e7ebe7] bg-white px-2 text-[11px] text-[#56625b] outline-none focus:border-[#83b69a] sm:px-3 sm:text-[12px]"
                >
                  {currencies.map((code) => (
                    <option key={code} value={code}>
                      {currencyLabel(code)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                aria-label="Swap currencies"
                title="Swap currencies"
                disabled={isLoading || !rates}
                onClick={swapCurrencies}
                className="mb-0.5 flex h-10 w-10 items-center justify-center rounded-lg border border-[#e7ebe7] text-[#47836a] transition hover:bg-[#f5f8f5] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowLeftRight size={16} />
              </button>
              <label className="min-w-0">
                <span className="mb-2 block text-[11px] font-medium text-[#65716a]">
                  To
                </span>
                <select
                  aria-label="To currency"
                  value={toCurrency}
                  disabled={isLoading || !rates}
                  onChange={(event) => setToCurrency(event.target.value)}
                  className="h-11 w-full min-w-0 rounded-lg border border-[#e7ebe7] bg-white px-2 text-[11px] text-[#56625b] outline-none focus:border-[#83b69a] sm:px-3 sm:text-[12px]"
                >
                  {currencies.map((code) => (
                    <option key={code} value={code}>
                      {currencyLabel(code)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {isLoading && (
              <p role="status" className="mt-4 text-[11px] text-[#76817b]">
                <RefreshCw size={13} className="mr-1.5 inline animate-spin" />
                Loading exchange rates…
              </p>
            )}
            {error && (
              <div role="alert" className="mt-4 rounded-lg bg-[#fff1ef] px-3 py-3 text-[11px] text-[#b85e54]">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => setRetryCount((count) => count + 1)}
                  className="mt-2 font-semibold underline"
                >
                  Retry
                </button>
              </div>
            )}
            {notice && (
              <p role="status" className="mt-4 rounded-lg bg-[#fff8e8] px-3 py-3 text-[10px] leading-5 text-[#8b6b32]">
                {notice}
              </p>
            )}
            {!isAmountValid && amount.trim() !== "" && (
              <p role="alert" className="mt-3 text-[11px] text-[#b85e54]">
                Enter a valid amount of zero or more.
              </p>
            )}
          </section>

          <section aria-live="polite" className="rounded-2xl bg-[#202b27] p-5 text-white sm:p-7">
            <p className="text-[11px] font-medium text-white/65">Converted amount</p>
            <p className="mt-2 break-words text-[30px] font-semibold tracking-[-1px] sm:text-[36px]">
              {isConversionValid
                ? formatCurrency(convertedAmount, toCurrency)
                : isLoading
                  ? "Loading…"
                  : "—"}
            </p>
            <p className="mt-2 text-[11px] text-white/65">
              {rates && isConversionValid
                ? `${formatCurrency(parsedAmount, fromCurrency)} converted to ${currencyLabel(toCurrency)}`
                : "Enter an amount and select currencies to see the result."}
            </p>
            {rates && exchangeRate !== null && (
              <div className="mt-7 rounded-xl bg-white/10 p-4">
                <p className="text-[10px] text-white/65">Exchange rate</p>
                <p className="mt-1.5 text-[13px] font-semibold">
                  1 {fromCurrency} ={" "}
                  {new Intl.NumberFormat("en", {
                    maximumFractionDigits: 6,
                  }).format(exchangeRate)}{" "}
                  {toCurrency}
                </p>
                <p className="mt-2 text-[9px] text-white/55">
                  Rates checked {rateUpdatedAt}
                </p>
              </div>
            )}
          </section>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-3xl text-[10px] leading-5 text-[#929c96]">
            Rates update daily. The amount you enter stays in your browser; only exchange-rate data is downloaded.
          </p>
        </div>
      </section>
    </main>
  );
}
