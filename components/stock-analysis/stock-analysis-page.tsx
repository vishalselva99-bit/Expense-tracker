"use client";

import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  ExternalLink,
  LineChart,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { FormEvent, useMemo, useRef, useState } from "react";

type StockMatch = {
  symbol: string;
  name: string;
  exchange: "BSE" | "NSE";
};

type HistoryPoint = {
  date: string;
  close: number;
  volume: number;
};

type NewsItem = {
  title: string;
  url: string;
  source: string;
  publishedAt: string;
};

type StockAnalysis = {
  symbol: string;
  history: HistoryPoint[];
  chartHistory: HistoryPoint[];
  dataSymbol: string;
  dataExchange: "BSE" | "NSE";
  dataSource: "Alpha Vantage" | "Yahoo Finance";
  fundamentals: StockFundamentals | null;
  fundamentalsError: string | null;
};

type StockFundamentals = {
  trailingPe: number | null;
  forwardPe: number | null;
  priceToBook: number | null;
  dividendYield: number | null;
  earningsPerShare: number | null;
  marketCap: number | null;
  returnOnEquity: number | null;
};

type StockMetric = {
  label: string;
  value: string;
  detail: string;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStockMatch(value: unknown): value is StockMatch {
  if (!isObject(value)) return false;
  return (
    typeof value.symbol === "string" &&
    typeof value.name === "string" &&
    (value.exchange === "BSE" || value.exchange === "NSE")
  );
}

function isHistoryPoint(value: unknown): value is HistoryPoint {
  if (!isObject(value)) return false;
  return (
    typeof value.date === "string" &&
    typeof value.close === "number" &&
    Number.isFinite(value.close) &&
    typeof value.volume === "number" &&
    Number.isFinite(value.volume)
  );
}

function isStockFundamentals(value: unknown): value is StockFundamentals {
  if (!isObject(value)) return false;
  return [
    value.trailingPe,
    value.forwardPe,
    value.priceToBook,
    value.dividendYield,
    value.earningsPerShare,
    value.marketCap,
    value.returnOnEquity,
  ].every(
    (metric) =>
      metric === null ||
      (typeof metric === "number" && Number.isFinite(metric)),
  );
}

function isNewsItem(value: unknown): value is NewsItem {
  if (!isObject(value)) return false;
  return (
    typeof value.title === "string" &&
    typeof value.url === "string" &&
    typeof value.source === "string" &&
    typeof value.publishedAt === "string"
  );
}

function isStockAnalysis(value: unknown): value is StockAnalysis {
  return (
    isObject(value) &&
    typeof value.symbol === "string" &&
    Array.isArray(value.history) &&
    value.history.length >= 2 &&
    value.history.every(isHistoryPoint) &&
    Array.isArray(value.chartHistory) &&
    value.chartHistory.length >= 2 &&
    value.chartHistory.every(isHistoryPoint) &&
    typeof value.dataSymbol === "string" &&
    (value.dataExchange === "BSE" || value.dataExchange === "NSE") &&
    (value.dataSource === "Alpha Vantage" ||
      value.dataSource === "Yahoo Finance") &&
    (value.fundamentals === null || isStockFundamentals(value.fundamentals)) &&
    (value.fundamentalsError === null ||
      typeof value.fundamentalsError === "string")
  );
}

function isNewsResponse(value: unknown): value is { news: NewsItem[] } {
  return (
    isObject(value) &&
    Array.isArray(value.news) &&
    value.news.every(isNewsItem)
  );
}

async function readJson(response: Response) {
  const payload: unknown = await response.json();
  if (!isObject(payload)) {
    throw new Error("The stock service returned an invalid response.");
  }
  if (!response.ok) {
    throw new Error(
      typeof payload.error === "string"
        ? payload.error
        : `The stock service returned HTTP ${response.status}.`,
    );
  }
  return payload;
}

function formatPrice(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatMultiple(value: number | null) {
  return value === null ? "Not available" : `${formatNumber(value)}x`;
}

function formatPercent(value: number | null) {
  return value === null
    ? "Not available"
    : `${formatNumber(value * 100)}%`;
}

function formatMarketCap(value: number | null) {
  return value === null
    ? "Not available"
    : `₹${formatNumber(value / 10_000_000)} Cr`;
}

function formatDate(value: string, options?: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-IN", options ?? {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
}

function average(values: number[]) {
  return values.length
    ? values.reduce((total, value) => total + value, 0) / values.length
    : null;
}

function calculateRsi(closes: number[], period = 14) {
  if (closes.length <= period) return null;

  let gains = 0;
  let losses = 0;
  for (let index = 1; index <= period; index += 1) {
    const change = closes[index] - closes[index - 1];
    if (change > 0) gains += change;
    else losses -= change;
  }

  let averageGain = gains / period;
  let averageLoss = losses / period;
  for (let index = period + 1; index < closes.length; index += 1) {
    const change = closes[index] - closes[index - 1];
    averageGain =
      (averageGain * (period - 1) + Math.max(change, 0)) / period;
    averageLoss =
      (averageLoss * (period - 1) + Math.max(-change, 0)) / period;
  }

  if (averageGain === 0 && averageLoss === 0) return 50;
  if (averageLoss === 0) return 100;
  return 100 - 100 / (1 + averageGain / averageLoss);
}

function calculateMacd(closes: number[]) {
  if (closes.length < 35) return null;
  const fastMultiplier = 2 / 13;
  const slowMultiplier = 2 / 27;
  let fast = closes[0];
  let slow = closes[0];
  let signal = 0;
  let macd = 0;
  let hasSignal = false;
  const signalMultiplier = 2 / 10;

  for (let index = 1; index < closes.length; index += 1) {
    fast = (closes[index] - fast) * fastMultiplier + fast;
    slow = (closes[index] - slow) * slowMultiplier + slow;
    macd = fast - slow;
    if (index < 25) continue;
    if (!hasSignal) {
      signal = macd;
      hasSignal = true;
    } else {
      signal = (macd - signal) * signalMultiplier + signal;
    }
  }
  return hasSignal ? { macd, histogram: macd - signal } : null;
}

function getIndicators(history: HistoryPoint[]): StockMetric[] {
  const closes = history.map((point) => point.close);
  const sma20 = closes.length >= 20 ? average(closes.slice(-20)) : null;
  const sma50 = closes.length >= 50 ? average(closes.slice(-50)) : null;
  const rsi = calculateRsi(closes);
  const macd = calculateMacd(closes);

  return [
    {
      label: "SMA · 20 days",
      value: sma20 === null ? "Not enough data" : formatPrice(sma20),
      detail: "Average closing price",
    },
    {
      label: "SMA · 50 days",
      value: sma50 === null ? "Not enough data" : formatPrice(sma50),
      detail: "Average closing price",
    },
    {
      label: "RSI · 14 days",
      value: rsi === null ? "Not enough data" : formatNumber(rsi),
      detail: "Below 30 oversold · above 70 overbought",
    },
    {
      label: "MACD · 12, 26, 9",
      value: macd === null ? "Not enough data" : formatNumber(macd.macd),
      detail:
        macd === null
          ? "Moving average convergence/divergence"
          : `Histogram ${formatNumber(macd.histogram)}`,
    },
  ];
}

function getValuationMetrics(
  fundamentals: StockFundamentals,
): StockMetric[] {
  return [
    {
      label: "P/E · trailing",
      value: formatMultiple(fundamentals.trailingPe),
      detail: "Price relative to trailing earnings",
    },
    {
      label: "P/E · forward",
      value: formatMultiple(fundamentals.forwardPe),
      detail: "Price relative to estimated earnings",
    },
    {
      label: "P/B",
      value: formatMultiple(fundamentals.priceToBook),
      detail: "Price relative to book value",
    },
    {
      label: "Dividend yield",
      value: formatPercent(fundamentals.dividendYield),
      detail: "Annual dividend yield",
    },
    {
      label: "EPS · trailing",
      value:
        fundamentals.earningsPerShare === null
          ? "Not available"
          : formatPrice(fundamentals.earningsPerShare),
      detail: "Earnings per share in INR",
    },
    {
      label: "Market cap",
      value: formatMarketCap(fundamentals.marketCap),
      detail: "Market capitalization in INR",
    },
    {
      label: "Return on equity",
      value: formatPercent(fundamentals.returnOnEquity),
      detail: "Net income relative to shareholder equity",
    },
  ];
}

function PriceChart({ history }: { history: HistoryPoint[] }) {
  const width = 800;
  const height = 300;
  const left = 82;
  const right = 18;
  const top = 16;
  const bottom = 58;
  const closes = history.map((point) => point.close);
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min || 1;
  const plotBottom = height - bottom;
  const plotHeight = plotBottom - top;
  const plotWidth = width - left - right;
  const points = history.map((point, index) => {
    const x = left + (index / Math.max(1, history.length - 1)) * plotWidth;
    const y = top + (1 - (point.close - min) / range) * plotHeight;
    return { x, y, point };
  });
  const line = points.map(({ x, y }) => `${x},${y}`).join(" ");
  const area = `${left},${plotBottom} ${line} ${width - right},${plotBottom}`;
  const yTicks = Array.from({ length: 5 }, (_, index) => {
    const fraction = index / 4;
    return {
      y: top + fraction * plotHeight,
      value: max - fraction * range,
    };
  });
  const xTickIndices = [
    ...new Set(
      Array.from({ length: 5 }, (_, index) =>
        Math.round((index / 4) * (history.length - 1)),
      ),
    ),
  ];

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label={`Weekly stock prices in Indian rupees by date, from ${formatDate(history[0].date)} to ${formatDate(history[history.length - 1].date)}`}
      >
        <defs>
          <linearGradient id="stock-chart-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#4c9270" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#4c9270" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {yTicks.map(({ y, value }) => {
          return (
            <g key={y}>
              <line
                x1={left}
                x2={width - right}
                y1={y}
                y2={y}
                stroke="#e7ebe7"
                strokeDasharray="4 6"
              />
              <text
                x={left - 10}
                y={y}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-[#929c96] text-[11px]"
              >
                ₹{formatNumber(value)}
              </text>
            </g>
          );
        })}
        <line
          x1={left}
          x2={left}
          y1={top}
          y2={plotBottom}
          stroke="#d8ded9"
        />
        <line
          x1={left}
          x2={width - right}
          y1={plotBottom}
          y2={plotBottom}
          stroke="#d8ded9"
        />
        <polygon points={area} fill="url(#stock-chart-fill)" />
        <polyline
          points={line}
          fill="none"
          stroke="#4c9270"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <title>Daily closing price</title>
        </polyline>
        {xTickIndices.map((index) => {
          const x = left + (index / Math.max(1, history.length - 1)) * plotWidth;
          const date = history[index].date;
          return (
            <g key={date}>
              <line
                x1={x}
                x2={x}
                y1={plotBottom}
                y2={plotBottom + 4}
                stroke="#d8ded9"
              />
              <text
                x={x}
                y={plotBottom + 17}
                textAnchor="middle"
                className="fill-[#929c96] text-[11px]"
              >
                {formatDate(date, { month: "short", year: "2-digit" })}
              </text>
            </g>
          );
        })}
        <text
          x={16}
          y={(top + plotBottom) / 2}
          textAnchor="middle"
          transform={`rotate(-90 16 ${(top + plotBottom) / 2})`}
          className="fill-[#65716a] text-[11px] font-medium"
        >
          Price (INR)
        </text>
        <text
          x={left + plotWidth / 2}
          y={height - 8}
          textAnchor="middle"
          className="fill-[#65716a] text-[11px] font-medium"
        >
          Date
        </text>
      </svg>
    </div>
  );
}

export default function StockAnalysisPage() {
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<StockMatch[]>([]);
  const [selectedStock, setSelectedStock] = useState<StockMatch | null>(null);
  const [analysis, setAnalysis] = useState<StockAnalysis | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [searchError, setSearchError] = useState("");
  const [analysisError, setAnalysisError] = useState("");
  const [newsError, setNewsError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingAnalysis, setIsLoadingAnalysis] = useState(false);
  const [isLoadingNews, setIsLoadingNews] = useState(false);
  const analysisRequest = useRef(0);
  const indicators = useMemo(
    () => (analysis ? getIndicators(analysis.history) : []),
    [analysis],
  );
  const valuationMetrics = useMemo(
    () =>
      analysis?.fundamentals
        ? getValuationMetrics(analysis.fundamentals)
        : [],
    [analysis],
  );
  const latest = analysis?.history.at(-1);
  const previous = analysis?.history.at(-2);
  const priceChange =
    latest && previous ? latest.close - previous.close : null;
  const percentageChange =
    priceChange !== null && previous
      ? (priceChange / previous.close) * 100
      : null;

  async function searchStocks(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    analysisRequest.current += 1;
    setSearchError("");
    setAnalysisError("");
    setNewsError("");
    setMatches([]);
    setAnalysis(null);
    setNews([]);
    setSelectedStock(null);
    setIsLoadingAnalysis(false);
    setIsLoadingNews(false);
    setIsSearching(true);

    try {
      const response = await fetch(
        `/api/stock-analysis?action=search&keywords=${encodeURIComponent(query.trim())}`,
      );
      const payload = await readJson(response);
      if (!Array.isArray(payload.results) || !payload.results.every(isStockMatch)) {
        throw new Error("The stock service returned invalid search results.");
      }
      setMatches(payload.results);
      if (payload.results.length === 0) {
        setSearchError("No Indian exchange listings matched that search.");
      }
    } catch (error) {
      setSearchError(
        error instanceof Error ? error.message : "Could not search stocks.",
      );
    } finally {
      setIsSearching(false);
    }
  }

  async function analyzeStock(stock: StockMatch) {
    const requestId = analysisRequest.current + 1;
    analysisRequest.current = requestId;
    setSelectedStock(stock);
    setMatches([]);
    setAnalysis(null);
    setNews([]);
    setAnalysisError("");
    setNewsError("");
    setIsLoadingAnalysis(true);
    setIsLoadingNews(true);

    const loadAnalysis = async () => {
      try {
        const response = await fetch(
          `/api/stock-analysis?action=analysis&symbol=${encodeURIComponent(stock.symbol)}`,
        );
        const payload = await readJson(response);
        if (!isStockAnalysis(payload)) {
          throw new Error("The stock service returned invalid analysis data.");
        }
        if (analysisRequest.current === requestId) setAnalysis(payload);
      } catch (error) {
        if (analysisRequest.current === requestId) {
          setAnalysisError(
            error instanceof Error ? error.message : "Could not load stock analysis.",
          );
        }
      }
    };

    const loadNews = async () => {
      try {
        const response = await fetch(
          `/api/stock-analysis?action=news&symbol=${encodeURIComponent(stock.symbol)}&name=${encodeURIComponent(stock.name)}`,
        );
        const payload = await readJson(response);
        if (!isNewsResponse(payload)) {
          throw new Error("The news service returned invalid results.");
        }
        if (analysisRequest.current === requestId) setNews(payload.news);
      } catch (error) {
        if (analysisRequest.current === requestId) {
          setNewsError(
            error instanceof Error ? error.message : "Could not load recent news.",
          );
        }
      }
    };

    try {
      await Promise.all([loadAnalysis(), loadNews()]);
    } finally {
      if (analysisRequest.current === requestId) setIsLoadingAnalysis(false);
      if (analysisRequest.current === requestId) setIsLoadingNews(false);
    }
  }

  async function refreshAnalysis() {
    if (selectedStock) await analyzeStock(selectedStock);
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
          href="/currency-converter"
          className="text-[11px] font-semibold text-[#47836a] transition hover:text-[#27694f]"
        >
          Currency converter <ArrowRight size={14} className="ml-1 inline" />
        </Link>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-5 sm:px-8 sm:pb-20 sm:pt-10 lg:px-10">
        <div className="max-w-2xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#eaf4ed] text-[#408467]">
            <LineChart size={20} />
          </span>
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[1.3px] text-[#47836a]">
            Indian markets
          </p>
          <h1 className="mt-2 text-[34px] font-semibold tracking-[-1.4px] sm:text-[42px]">
            Stock analysis
          </h1>
          <p className="mt-3 text-[13px] leading-6 text-[#76817b]">
            Explore daily closing prices, technical indicators, and recent
            headlines for Indian exchange listings.
          </p>
        </div>

        <section className="mt-8 rounded-2xl border border-[#edf0ed] bg-white p-5 sm:p-7">
          <form
            onSubmit={searchStocks}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <label className="min-w-0 flex-1">
              <span className="mb-2 block text-[11px] font-medium text-[#65716a]">
                Company name or ticker
              </span>
              <input
                aria-label="Search Indian stocks"
                type="search"
                minLength={2}
                maxLength={60}
                required
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="For example, Reliance"
                className="h-12 w-full rounded-lg border border-[#e7ebe7] bg-transparent px-3 text-[13px] outline-none placeholder:text-[#a0a9a4] focus:border-[#83b69a]"
              />
            </label>
            <button
              type="submit"
              disabled={isSearching}
              className="inline-flex h-12 items-center justify-center gap-2 self-end rounded-lg bg-[#378466] px-5 text-[12px] font-semibold text-white transition hover:bg-[#2c7256] disabled:cursor-wait disabled:opacity-60 sm:min-w-32"
            >
              {isSearching ? (
                <RefreshCw size={15} className="animate-spin" />
              ) : (
                <Search size={15} />
              )}
              {isSearching ? "Searching…" : "Search stocks"}
            </button>
          </form>

          {searchError && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-[#fff8e8] px-3 py-3 text-[11px] leading-5 text-[#8b6b32]"
            >
              {searchError}
            </p>
          )}

          {matches.length > 0 && (
            <div className="mt-5">
              <h2 className="text-[12px] font-semibold">Search results</h2>
              <ul className="mt-2 divide-y divide-[#edf0ed] rounded-xl border border-[#edf0ed]">
                {matches.map((stock) => (
                  <li key={stock.symbol}>
                    <button
                      type="button"
                      disabled={isLoadingAnalysis}
                      onClick={() => void analyzeStock(stock)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-[#f7f8f6] disabled:opacity-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] font-semibold">
                          {stock.name}
                        </span>
                        <span className="mt-1 block text-[10px] text-[#929c96]">
                          {stock.symbol} · {stock.exchange}
                        </span>
                      </span>
                      <ArrowRight size={15} className="shrink-0 text-[#47836a]" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {selectedStock && (
          <section className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[1px] text-[#929c96]">
                  {selectedStock.exchange} · India
                </p>
                <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.5px]">
                  {selectedStock.name}
                  <span className="ml-2 text-[12px] font-medium text-[#929c96]">
                    {selectedStock.symbol}
                  </span>
                </h2>
                {analysis && (
                  <p className="mt-1 text-[9px] text-[#929c96]">
                    Price data: {analysis.dataSymbol} ({analysis.dataExchange}) ·{" "}
                    {analysis.dataSource}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={isLoadingAnalysis || isLoadingNews}
                onClick={() => void refreshAnalysis()}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#e7ebe7] px-3 text-[10px] font-semibold text-[#65716a] transition hover:bg-[#f7f8f6] disabled:opacity-50"
              >
                <RefreshCw
                  size={13}
                  className={
                    isLoadingAnalysis || isLoadingNews ? "animate-spin" : ""
                  }
                />
                Refresh
              </button>
            </div>

            {isLoadingAnalysis && (
              <p role="status" className="mt-5 text-[11px] text-[#76817b]">
                <RefreshCw size={14} className="mr-2 inline animate-spin" />
                Loading daily price history…
              </p>
            )}
            {isLoadingNews && (
              <p role="status" className="mt-2 text-[11px] text-[#76817b]">
                <RefreshCw size={14} className="mr-2 inline animate-spin" />
                Loading recent headlines…
              </p>
            )}

            {analysisError && (
              <div
                role="alert"
                className="mt-5 rounded-xl bg-[#fff8e8] px-4 py-4 text-[11px] leading-5 text-[#8b6b32]"
              >
                <p>{analysisError}</p>
                <button
                  type="button"
                  onClick={() => void refreshAnalysis()}
                  className="mt-2 font-semibold underline"
                >
                  Try again
                </button>
              </div>
            )}

            {analysis && latest && (
              <>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <section className="rounded-2xl border border-[#edf0ed] bg-white p-5 sm:p-6">
                    <p className="text-[10px] font-medium text-[#929c96]">
                      Last close
                    </p>
                    <p className="mt-2 text-[29px] font-semibold tracking-[-1px]">
                      {formatPrice(latest.close)}
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                      {priceChange !== null &&
                        percentageChange !== null &&
                        (priceChange >= 0 ? (
                          <TrendingUp size={14} className="text-[#47836a]" />
                        ) : (
                          <TrendingDown size={14} className="text-[#b85e54]" />
                        ))}
                      <span
                        className={
                          priceChange !== null && priceChange < 0
                            ? "text-[#b85e54]"
                            : "text-[#47836a]"
                        }
                      >
                        {priceChange === null || percentageChange === null
                          ? "—"
                          : `${priceChange >= 0 ? "+" : ""}${formatPrice(priceChange)} (${percentageChange >= 0 ? "+" : ""}${formatNumber(percentageChange)}%)`}
                      </span>
                      <span className="text-[#929c96]">
                        vs. previous close · {formatDate(latest.date)}
                      </span>
                    </p>
                  </section>
                  <section className="rounded-2xl border border-[#edf0ed] bg-white p-5 sm:p-6">
                    <p className="text-[10px] font-medium text-[#929c96]">
                      Latest reported volume
                    </p>
                    <p className="mt-2 text-[29px] font-semibold tracking-[-1px]">
                      {formatNumber(latest.volume)}
                    </p>
                    <p className="mt-2 text-[11px] text-[#929c96]">
                      Shares · {formatDate(latest.date)}
                    </p>
                  </section>
                </div>

                <section className="mt-4 rounded-2xl border border-[#edf0ed] bg-white p-5 sm:p-7">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-[14px] font-semibold">Closing price</h3>
                      <p className="mt-1 text-[10px] text-[#929c96]">
                        Weekly closing prices over the last 1 year
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eaf4ed] px-2.5 py-1 text-[9px] font-semibold text-[#47836a]">
                      <Activity size={12} />
                      Weekly · INR
                    </span>
                  </div>
                  <div className="mt-5">
                    <PriceChart history={analysis.chartHistory} />
                  </div>
                </section>

                <section className="mt-4">
                  <div className="mb-3 flex items-end justify-between gap-3">
                    <div>
                      <h3 className="text-[14px] font-semibold">
                        Technical indicators
                      </h3>
                      <p className="mt-1 text-[10px] text-[#929c96]">
                        Calculated from daily closing prices; not investment advice.
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {indicators.map((indicator) => (
                      <article
                        key={indicator.label}
                        className="rounded-xl border border-[#edf0ed] bg-white p-4"
                      >
                        <p className="text-[10px] font-medium text-[#929c96]">
                          {indicator.label}
                        </p>
                        <p className="mt-2 break-words text-[16px] font-semibold">
                          {indicator.value}
                        </p>
                        <p className="mt-1 text-[9px] leading-4 text-[#929c96]">
                          {indicator.detail}
                        </p>
                      </article>
                    ))}
                  </div>
                </section>

                <section className="mt-4">
                  <div className="mb-3">
                    <h3 className="text-[14px] font-semibold">
                      Valuation &amp; fundamentals
                    </h3>
                    <p className="mt-1 text-[10px] text-[#929c96]">
                      Company valuation data from Yahoo Finance; values may be delayed.
                    </p>
                  </div>
                  {analysis.fundamentals ? (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                      {valuationMetrics.map((metric) => (
                        <article
                          key={metric.label}
                          className="rounded-xl border border-[#edf0ed] bg-white p-4"
                        >
                          <p className="text-[10px] font-medium text-[#929c96]">
                            {metric.label}
                          </p>
                          <p className="mt-2 break-words text-[16px] font-semibold">
                            {metric.value}
                          </p>
                          <p className="mt-1 text-[9px] leading-4 text-[#929c96]">
                            {metric.detail}
                          </p>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p
                      role="status"
                      className="rounded-xl border border-[#edf0ed] bg-white p-4 text-[11px] text-[#929c96]"
                    >
                      {analysis.fundamentalsError ??
                        "Valuation metrics are not available for this listing."}
                    </p>
                  )}
                </section>

              </>
            )}

            <section className="mt-5 rounded-2xl border border-[#edf0ed] bg-white p-5 sm:p-7">
              <div>
                <h3 className="text-[14px] font-semibold">Recent news</h3>
                <p className="mt-1 text-[10px] text-[#929c96]">
                  Latest headlines related to {selectedStock.name}
                </p>
              </div>
              {newsError ? (
                <div
                  role="alert"
                  className="mt-4 rounded-lg bg-[#fff8e8] px-3 py-3 text-[11px] leading-5 text-[#8b6b32]"
                >
                  <p>{newsError}</p>
                  <button
                    type="button"
                    onClick={() => void refreshAnalysis()}
                    className="mt-2 font-semibold underline"
                  >
                    Try again
                  </button>
                </div>
              ) : news.length > 0 ? (
                <ul className="mt-4 divide-y divide-[#edf0ed]">
                  {news.map((item) => (
                    <li
                      key={`${item.url}-${item.publishedAt}`}
                      className="py-4 first:pt-0 last:pb-0"
                    >
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group inline-flex items-start gap-2 text-[12px] font-semibold leading-5 transition hover:text-[#35866b]"
                      >
                        <span>{item.title}</span>
                        <ExternalLink
                          size={13}
                          className="mt-1 shrink-0 text-[#929c96]"
                        />
                      </a>
                      <p className="mt-1 text-[9px] text-[#929c96]">
                        {item.source} · {formatDate(item.publishedAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 rounded-lg bg-[#f7f8f6] px-3 py-4 text-[11px] text-[#929c96]">
                  {isLoadingNews
                    ? "Loading headlines…"
                    : "No recent headlines were returned for this listing."}
                </p>
              )}
            </section>
          </section>
        )}

        <div className="mt-6 flex items-start gap-2 text-[10px] leading-5 text-[#929c96]">
          <Activity size={13} className="mt-0.5 shrink-0" />
          <p>
            Prices are end-of-day closing data, not live quotes. Technical
            indicators are informational only. Closing prices use Alpha
            Vantage, with Yahoo Finance as a fallback; headlines come from
            Google News. Data availability and provider limits apply.
            {" "}
            <Link
              href="/"
              className="font-semibold text-[#47836a] hover:underline"
            >
              Back to home <ArrowUpRight size={11} className="inline" />
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
