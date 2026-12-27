import { NextResponse } from "next/server";
import { request as httpsRequest } from "node:https";

const API_URL = "https://www.alphavantage.co/query";
const YAHOO_SEARCH_URL = "https://query1.finance.yahoo.com/v1/finance/search";
const YAHOO_CHART_URL = "https://query1.finance.yahoo.com/v8/finance/chart";
const YAHOO_FINANCE_URL = "https://finance.yahoo.com/quote";
const INDIA_EXCHANGE_SYMBOL = /^[A-Z0-9][A-Z0-9.-]{0,31}\.(?:BSE|NSE)$/i;
const GOOGLE_NEWS_URL = "https://news.google.com/rss/search";
const MIN_PROVIDER_REQUEST_INTERVAL_MS = 2_000;

type JsonObject = Record<string, unknown>;
type StockHistoryPoint = {
  date: string;
  close: number;
  volume: number;
};
type StockSearchResult = {
  symbol: string;
  name: string;
  exchange: "BSE" | "NSE";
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
type CachedProviderResponse = {
  expiresAt: number;
  payload: JsonObject;
};
type YahooStockHistory = {
  dataSymbol: string;
  dataExchange: "BSE" | "NSE";
  history: StockHistoryPoint[];
  chartHistory: StockHistoryPoint[];
};

const providerCache = new Map<string, CachedProviderResponse>();
const yahooHistoryCache = new Map<
  string,
  { expiresAt: number; history: StockHistoryPoint[] }
>();
const yahooFundamentalsCache = new Map<
  string,
  { expiresAt: number; fundamentals: StockFundamentals }
>();
let providerRequestQueue: Promise<void> = Promise.resolve();
let lastProviderRequestAt = 0;

class StockProviderError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "StockProviderError";
  }
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseStockHistory(
  payload: JsonObject,
  seriesName: string,
): StockHistoryPoint[] | null {
  const timeSeries = Object.entries(payload).find(
    ([key, value]) => key.startsWith(seriesName) && isJsonObject(value),
  )?.[1];
  if (!isJsonObject(timeSeries)) return null;

  return Object.entries(timeSeries)
    .flatMap(([date, row]) => {
      if (!isJsonObject(row) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return [];
      }
      const close = Number(row["4. close"]);
      const volume = Number(row["5. volume"]);
      if (
        !Number.isFinite(close) ||
        close <= 0 ||
        !Number.isFinite(volume) ||
        volume < 0
      ) {
        return [];
      }
      return [{ date, close, volume }];
    })
    .sort((left, right) => left.date.localeCompare(right.date));
}

function toWeeklyHistory(history: StockHistoryPoint[]) {
  const weeks = new Map<string, StockHistoryPoint>();
  for (const point of history) {
    const weekStart = new Date(`${point.date}T00:00:00.000Z`);
    weekStart.setUTCDate(
      weekStart.getUTCDate() - ((weekStart.getUTCDay() + 6) % 7),
    );
    weeks.set(weekStart.toISOString().slice(0, 10), point);
  }
  return Array.from(weeks.values());
}

async function fetchYahooCandidate(symbol: string) {
  const cached = yahooHistoryCache.get(symbol);
  if (cached && cached.expiresAt > Date.now()) return cached.history;
  yahooHistoryCache.delete(symbol);

  const url = new URL(`${YAHOO_CHART_URL}/${encodeURIComponent(symbol)}`);
  url.searchParams.set("range", "1y");
  url.searchParams.set("interval", "1d");
  const response = await fetch(url, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0",
    },
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new StockProviderError(
      `Yahoo Finance returned HTTP ${response.status}.`,
      502,
    );
  }

  const payload: unknown = await response.json();
  if (!isJsonObject(payload) || !isJsonObject(payload.chart)) return null;
  const result = Array.isArray(payload.chart.result)
    ? payload.chart.result[0]
    : null;
  if (!isJsonObject(result) || !Array.isArray(result.timestamp)) return null;
  const timestamps = result.timestamp;

  const indicators = isJsonObject(result.indicators)
    ? result.indicators
    : null;
  const quotes =
    indicators && Array.isArray(indicators.quote)
      ? indicators.quote[0]
      : null;
  if (!isJsonObject(quotes)) return null;
  const closeValues = quotes.close;
  const volumeValues = quotes.volume;
  if (!Array.isArray(closeValues) || !Array.isArray(volumeValues)) return null;

  const history = timestamps.flatMap((timestamp, index) => {
    const close = closeValues[index];
    const volume = volumeValues[index];
    if (
      typeof timestamp !== "number" ||
      !Number.isFinite(timestamp) ||
      typeof close !== "number" ||
      !Number.isFinite(close) ||
      close <= 0 ||
      typeof volume !== "number" ||
      !Number.isFinite(volume) ||
      volume < 0
    ) {
      return [];
    }

    const date = new Date(timestamp * 1_000);
    if (!Number.isFinite(date.getTime())) return [];
    return [{
      date: date.toISOString().slice(0, 10),
      close,
      volume,
    }];
  }).sort((left, right) => left.date.localeCompare(right.date));

  if (history.length < 2) return null;
  yahooHistoryCache.set(symbol, {
    expiresAt: Date.now() + 86_400_000,
    history,
  });
  return history;
}

async function fetchYahooFallback(symbol: string): Promise<YahooStockHistory> {
  const separator = symbol.lastIndexOf(".");
  const ticker = symbol.slice(0, separator);
  const exchange = symbol.slice(separator + 1).toUpperCase();
  if (!/^[A-Z0-9]+$/.test(ticker)) {
    throw new StockProviderError(
      "This listing is not supported by Alpha Vantage, and no alternate price history is available.",
      404,
    );
  }

  const yahooExchanges =
    exchange === "NSE" ? ["NS", "BO"] : ["BO", "NS"];
  let selected: { symbol: string; history: StockHistoryPoint[] } | null = null;

  for (let index = 0; index < yahooExchanges.length; index += 1) {
    const suffix = yahooExchanges[index];
    const yahooSymbol = `${ticker}.${suffix}`;
    const history = await fetchYahooCandidate(yahooSymbol);
    if (!history) continue;

    selected = { symbol: yahooSymbol, history };
    if (history.length >= 50 || index === yahooExchanges.length - 1) break;
  }

  if (!selected) {
    throw new StockProviderError(
      "This listing is not supported by Alpha Vantage, and no alternate price history was found.",
      404,
    );
  }

  const latestDate = selected.history[selected.history.length - 1].date;
  const startDate = new Date(`${latestDate}T00:00:00.000Z`);
  startDate.setUTCFullYear(startDate.getUTCFullYear() - 1);
  const oneYearAgo = startDate.toISOString().slice(0, 10);
  const history = selected.history.filter((point) => point.date >= oneYearAgo);
  const chartHistory = toWeeklyHistory(history);
  if (history.length < 2 || chartHistory.length < 2) {
    throw new StockProviderError(
      "The alternate provider returned too little history to analyze this listing.",
      404,
    );
  }

  return {
    dataSymbol: selected.symbol,
    dataExchange: selected.symbol.endsWith(".NS") ? "NSE" : "BSE",
    history,
    chartHistory,
  };
}

function readYahooRawMetric(module: unknown, key: string): number | null {
  if (!isJsonObject(module)) return null;
  const metric = module[key];
  if (
    !isJsonObject(metric) ||
    typeof metric.raw !== "number" ||
    !Number.isFinite(metric.raw)
  ) {
    return null;
  }
  return metric.raw;
}

function requestYahooFinancePage(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = httpsRequest(
      url,
      {
        maxHeaderSize: 64 * 1024,
        headers: {
          Accept: "text/html",
          "User-Agent": "Mozilla/5.0",
        },
      },
      (response) => {
        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer | string) => {
          const buffer = typeof chunk === "string" ? Buffer.from(chunk) : chunk;
          size += buffer.length;
          if (size > 5 * 1024 * 1024) {
            response.destroy(
              new StockProviderError(
                "Yahoo Finance returned an oversized valuation response.",
                502,
              ),
            );
            return;
          }
          chunks.push(buffer);
        });
        response.on("error", reject);
        response.on("end", () => {
          if (response.statusCode !== 200) {
            reject(
              new StockProviderError(
                `Yahoo Finance returned HTTP ${response.statusCode ?? "unknown"} for valuation data.`,
                502,
              ),
            );
            return;
          }
          resolve(Buffer.concat(chunks).toString("utf8"));
        });
      },
    );
    request.setTimeout(20_000, () => {
      request.destroy(
        new StockProviderError("Yahoo Finance valuation request timed out.", 502),
      );
    });
    request.on("error", reject);
    request.end();
  });
}

async function fetchYahooFundamentals(
  symbol: string,
): Promise<StockFundamentals> {
  const cached = yahooFundamentalsCache.get(symbol);
  if (cached && cached.expiresAt > Date.now()) return cached.fundamentals;
  yahooFundamentalsCache.delete(symbol);

  const html = await requestYahooFinancePage(
    `${YAHOO_FINANCE_URL}/${encodeURIComponent(symbol)}/key-statistics/`,
  );
  const quoteSummaryUrl = `https://query1.finance.yahoo.com/v10/finance/quoteSummary/${symbol}?`;
  const dataUrlIndex = html.indexOf(quoteSummaryUrl);
  if (dataUrlIndex < 0) {
    throw new StockProviderError(
      "Yahoo Finance did not include valuation data for this listing.",
      502,
    );
  }

  const scriptStart = html.lastIndexOf("<script", dataUrlIndex);
  const scriptEnd = html.indexOf(">", dataUrlIndex);
  const contentEnd = html.indexOf("</script>", scriptEnd);
  const scriptTag = html.slice(scriptStart, scriptEnd + 1);
  if (
    scriptStart < 0 ||
    scriptEnd < 0 ||
    contentEnd < 0 ||
    !scriptTag.includes("data-sveltekit-fetched")
  ) {
    throw new StockProviderError(
      "Yahoo Finance returned an unreadable valuation response.",
      502,
    );
  }

  let envelope: unknown;
  try {
    envelope = JSON.parse(html.slice(scriptEnd + 1, contentEnd));
  } catch {
    throw new StockProviderError(
      "Yahoo Finance returned invalid valuation data.",
      502,
    );
  }
  if (!isJsonObject(envelope) || envelope.status !== 200) {
    throw new StockProviderError(
      "Yahoo Finance could not load valuation data for this listing.",
      502,
    );
  }

  if (typeof envelope.body !== "string") {
    throw new StockProviderError(
      "Yahoo Finance returned an incomplete valuation response.",
      502,
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(envelope.body);
  } catch {
    throw new StockProviderError(
      "Yahoo Finance returned invalid valuation data.",
      502,
    );
  }
  const summary = isJsonObject(payload) ? payload.quoteSummary : null;
  const result =
    isJsonObject(summary) && Array.isArray(summary.result)
      ? summary.result[0]
      : null;
  if (!isJsonObject(result)) {
    throw new StockProviderError(
      "Yahoo Finance did not return valuation data for this listing.",
      502,
    );
  }

  const fundamentals = {
    trailingPe: readYahooRawMetric(result.summaryDetail, "trailingPE"),
    forwardPe: readYahooRawMetric(result.defaultKeyStatistics, "forwardPE"),
    priceToBook: readYahooRawMetric(
      result.defaultKeyStatistics,
      "priceToBook",
    ),
    dividendYield: readYahooRawMetric(result.summaryDetail, "dividendYield"),
    earningsPerShare: readYahooRawMetric(
      result.defaultKeyStatistics,
      "trailingEps",
    ),
    marketCap: readYahooRawMetric(result.price, "marketCap"),
    returnOnEquity: readYahooRawMetric(
      result.financialData,
      "returnOnEquity",
    ),
  };
  yahooFundamentalsCache.set(symbol, {
    expiresAt: Date.now() + 86_400_000,
    fundamentals,
  });
  return fundamentals;
}

async function loadYahooFundamentals(symbol: string) {
  try {
    return {
      fundamentals: await fetchYahooFundamentals(symbol),
      fundamentalsError: null,
    };
  } catch (error) {
    if (!(error instanceof StockProviderError)) {
      console.error("Could not load Yahoo Finance valuation data.", error);
    }
    return {
      fundamentals: null,
      fundamentalsError:
        "Valuation metrics are temporarily unavailable for this listing.",
    };
  }
}

async function searchYahooIndia(
  keywords: string,
): Promise<StockSearchResult[]> {
  const url = new URL(YAHOO_SEARCH_URL);
  url.searchParams.set("q", keywords);
  url.searchParams.set("quotesCount", "20");
  url.searchParams.set("newsCount", "0");
  url.searchParams.set("listsCount", "0");

  const response = await fetch(url, {
    next: { revalidate: 3_600 },
    headers: {
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0",
    },
  });
  if (!response.ok) {
    throw new StockProviderError(
      `Yahoo Finance search returned HTTP ${response.status}.`,
      502,
    );
  }

  const payload: unknown = await response.json();
  if (!isJsonObject(payload) || !Array.isArray(payload.quotes)) {
    throw new StockProviderError(
      "Yahoo Finance returned invalid stock-search results.",
      502,
    );
  }

  return payload.quotes.flatMap((quote) => {
    if (!isJsonObject(quote) || quote.quoteType !== "EQUITY") return [];
    const yahooSymbol = quote.symbol;
    const name =
      typeof quote.longname === "string"
        ? quote.longname
        : typeof quote.shortname === "string"
          ? quote.shortname
          : null;
    if (typeof yahooSymbol !== "string" || !name) return [];

    const match = /^([A-Z0-9]+)\.(NS|BO)$/i.exec(yahooSymbol);
    if (!match) return [];
    const suffix = match[2].toUpperCase();
    const exchange: StockSearchResult["exchange"] =
      suffix === "NS" ? "NSE" : "BSE";
    return [{
      symbol: `${match[1].toUpperCase()}.${suffix === "NS" ? "NSE" : "BSE"}`,
      name,
      exchange,
    }];
  }).slice(0, 10);
}

function getProviderError(payload: JsonObject) {
  const message = [payload.Note, payload.Information, payload["Error Message"]].find(
    (value): value is string => typeof value === "string",
  );

  if (!message) return null;

  const normalizedMessage = message.toLowerCase();
  if (
    normalizedMessage.includes("per second") ||
    normalizedMessage.includes("spreading out")
  ) {
    return new StockProviderError(
      "The free stock-data service allows one request per second. Please wait a moment and try again.",
      429,
    );
  }

  if (
    normalizedMessage.includes("frequency") ||
    normalizedMessage.includes("rate limit") ||
    normalizedMessage.includes("call volume")
  ) {
    return new StockProviderError(
      "The free stock-data request limit has been reached. Please try again later.",
      429,
    );
  }

  if (
    normalizedMessage.includes("api key") ||
    normalizedMessage.includes("apikey")
  ) {
    return new StockProviderError(
      "The stock-data provider rejected its API key. Check ALPHA_VANTAGE_API_KEY.",
      502,
    );
  }

  return new StockProviderError(
    `The stock-data provider returned an error: ${message.slice(0, 240)}`,
    502,
  );
}

function canUseYahooFallback(error: unknown) {
  return (
    error instanceof StockProviderError &&
    (error.status === 429 ||
      error.status === 502 ||
      error.status === 503)
  );
}

async function fetchProvider(
  parameters: Record<string, string>,
  cacheSeconds: number,
): Promise<JsonObject> {
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY?.trim();
  if (!apiKey) {
    throw new StockProviderError(
      "Stock data is not configured. Add ALPHA_VANTAGE_API_KEY to .env.local and restart the app.",
      503,
    );
  }

  const cacheKey = JSON.stringify(
    Object.entries(parameters).sort(([left], [right]) =>
      left.localeCompare(right),
    ),
  );
  const now = Date.now();
  for (const [key, entry] of providerCache) {
    if (entry.expiresAt <= now) providerCache.delete(key);
  }
  const cached = providerCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.payload;
  providerCache.delete(cacheKey);

  const url = new URL(API_URL);
  for (const [key, value] of Object.entries({
    ...parameters,
    apikey: apiKey,
  })) {
    url.searchParams.set(key, value);
  }

  const previousRequest = providerRequestQueue;
  let releaseRequest = () => {};
  providerRequestQueue = new Promise<void>((resolve) => {
    releaseRequest = resolve;
  });

  await previousRequest;
  try {
    const cachedAfterQueue = providerCache.get(cacheKey);
    if (cachedAfterQueue && cachedAfterQueue.expiresAt > Date.now()) {
      return cachedAfterQueue.payload;
    }

    const waitMs = Math.max(
      0,
      MIN_PROVIDER_REQUEST_INTERVAL_MS -
        (Date.now() - lastProviderRequestAt),
    );
    if (waitMs > 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, waitMs));
    }
    lastProviderRequestAt = Date.now();

    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) {
      throw new StockProviderError(
        `The stock-data provider returned HTTP ${response.status}.`,
        502,
      );
    }

    const payload: unknown = await response.json();
    if (!isJsonObject(payload)) {
      throw new StockProviderError(
        "The stock-data provider returned an invalid response.",
        502,
      );
    }

    const providerError = getProviderError(payload);
    if (providerError) throw providerError;

    providerCache.set(cacheKey, {
      expiresAt: Date.now() + cacheSeconds * 1_000,
      payload,
    });
    return payload;
  } finally {
    releaseRequest();
  }
}

function decodeXmlEntities(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_entity, decimal: string) =>
      String.fromCodePoint(Number(decimal)),
    )
    .replace(/&#x([0-9a-f]+);/gi, (_entity, hexadecimal: string) =>
      String.fromCodePoint(Number.parseInt(hexadecimal, 16)),
    );
}

function readXmlTag(item: string, tag: string) {
  const match = new RegExp(
    `<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`,
    "i",
  ).exec(item);
  return match ? decodeXmlEntities(match[1].trim()) : "";
}

async function fetchNews(name: string, symbol: string) {
  const url = new URL(GOOGLE_NEWS_URL);
  url.searchParams.set("q", `${name} ${symbol} stock`);
  url.searchParams.set("hl", "en-IN");
  url.searchParams.set("gl", "IN");
  url.searchParams.set("ceid", "IN:en");

  const response = await fetch(url, {
    next: { revalidate: 1_800 },
  });
  if (!response.ok) {
    throw new StockProviderError(
      `Google News returned HTTP ${response.status}.`,
      502,
    );
  }

  const xml = await response.text();
  if (!xml.includes("<rss") || !xml.includes("<channel")) {
    throw new StockProviderError(
      "Google News returned an invalid RSS feed.",
      502,
    );
  }

  const items = xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi) ?? [];
  const news = items.flatMap((item) => {
    const title = readXmlTag(item, "title");
    const rawUrl = readXmlTag(item, "link");
    const publishedAt = Date.parse(readXmlTag(item, "pubDate"));
    if (!title || !rawUrl || !Number.isFinite(publishedAt)) return [];

    try {
      const link = new URL(rawUrl);
      if (link.protocol !== "https:" && link.protocol !== "http:") return [];
      return [{
        title,
        url: link.toString(),
        source: readXmlTag(item, "source") || "Google News",
        publishedAt: new Date(publishedAt).toISOString(),
      }];
    } catch {
      return [];
    }
  });

  return news.slice(0, 5);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  try {
    if (action === "search") {
      const keywords = searchParams.get("keywords")?.trim() ?? "";
      if (keywords.length < 2 || keywords.length > 60) {
        return NextResponse.json(
          { error: "Enter between 2 and 60 characters to search." },
          { status: 400 },
        );
      }

      let results: StockSearchResult[] = [];
      try {
        const payload = await fetchProvider(
          { function: "SYMBOL_SEARCH", keywords },
          86_400,
        );
        const matches = Array.isArray(payload.bestMatches)
          ? payload.bestMatches.filter(isJsonObject)
          : [];
        results = matches.flatMap((match) => {
          const symbol = match["1. symbol"];
          const name = match["2. name"];
          const region = match["4. region"];
          const type = match["3. type"];
          if (
            typeof symbol !== "string" ||
            !INDIA_EXCHANGE_SYMBOL.test(symbol) ||
            typeof name !== "string" ||
            typeof region !== "string" ||
            !region.toLowerCase().startsWith("india") ||
            typeof type !== "string" ||
            type.toLowerCase() !== "equity"
          ) {
            return [];
          }

          const exchange: StockSearchResult["exchange"] = symbol
            .toUpperCase()
            .endsWith(".BSE")
            ? "BSE"
            : "NSE";
          return [{ symbol, name, exchange }];
        });
      } catch (error) {
        if (!canUseYahooFallback(error)) throw error;
        results = await searchYahooIndia(keywords);
      }

      if (results.length === 0) results = await searchYahooIndia(keywords);

      return NextResponse.json({ results });
    }

    if (action === "analysis") {
      const symbol = searchParams.get("symbol")?.trim().toUpperCase() ?? "";
      if (!INDIA_EXCHANGE_SYMBOL.test(symbol)) {
        return NextResponse.json(
          { error: "Choose an Indian stock listing from the search results." },
          { status: 400 },
        );
      }

      let history: StockHistoryPoint[] | null = null;
      let chartHistory: StockHistoryPoint[] | null = null;
      let useYahooFallback = false;

      try {
        const dailyPayload = await fetchProvider(
          {
            datatype: "json",
            function: "TIME_SERIES_DAILY",
            outputsize: "compact",
            symbol,
          },
          86_400,
        );
        history = parseStockHistory(dailyPayload, "Time Series");
        if (!history || history.length < 2) useYahooFallback = true;

        if (!useYahooFallback) {
          const weeklyPayload = await fetchProvider(
            {
              datatype: "json",
              function: "TIME_SERIES_WEEKLY",
              symbol,
            },
            86_400,
          );
          const weeklyHistory = parseStockHistory(
            weeklyPayload,
            "Weekly Time Series",
          );
          if (!weeklyHistory || weeklyHistory.length < 2) {
            useYahooFallback = true;
          } else {
            const latestWeeklyDate = new Date(
              `${weeklyHistory[weeklyHistory.length - 1].date}T00:00:00.000Z`,
            );
            latestWeeklyDate.setUTCFullYear(
              latestWeeklyDate.getUTCFullYear() - 1,
            );
            const oneYearAgo = latestWeeklyDate.toISOString().slice(0, 10);
            chartHistory = weeklyHistory.filter(
              (point) => point.date >= oneYearAgo,
            );
            if (chartHistory.length < 2) useYahooFallback = true;
          }
        }
      } catch (error) {
        if (canUseYahooFallback(error)) {
          useYahooFallback = true;
        } else {
          throw error;
        }
      }

      if (useYahooFallback) {
        const fallback = await fetchYahooFallback(symbol);
        const valuation = await loadYahooFundamentals(fallback.dataSymbol);
        return NextResponse.json({
          symbol,
          history: fallback.history,
          chartHistory: fallback.chartHistory,
          dataSymbol: fallback.dataSymbol,
          dataExchange: fallback.dataExchange,
          dataSource: "Yahoo Finance",
          ...valuation,
        });
      }

      if (!history || !chartHistory) {
        throw new StockProviderError(
          "No usable price history is available for this listing.",
          404,
        );
      }

      const yahooSymbol = symbol.toUpperCase().endsWith(".NSE")
        ? `${symbol.slice(0, -4)}.NS`
        : `${symbol.slice(0, -4)}.BO`;
      const valuation = await loadYahooFundamentals(yahooSymbol);
      return NextResponse.json({
        symbol,
        history,
        chartHistory,
        dataSymbol: symbol,
        dataExchange: symbol.toUpperCase().endsWith(".NSE") ? "NSE" : "BSE",
        dataSource: "Alpha Vantage",
        ...valuation,
      });
    }

    if (action === "news") {
      const symbol = searchParams.get("symbol")?.trim().toUpperCase() ?? "";
      const name = searchParams.get("name")?.trim() ?? "";
      if (!INDIA_EXCHANGE_SYMBOL.test(symbol) || name.length < 2 || name.length > 100) {
        return NextResponse.json(
          { error: "Choose an Indian stock listing from the search results." },
          { status: 400 },
        );
      }

      return NextResponse.json({ news: await fetchNews(name, symbol) });
    }

    return NextResponse.json(
      { error: "Choose a valid stock-analysis action." },
      { status: 400 },
    );
  } catch (error) {
    if (error instanceof StockProviderError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("Stock analysis request failed.", error);
    return NextResponse.json(
      {
        error:
          action === "news"
            ? "Could not load recent news. Please try again later."
            : "Could not load stock data. Please try again later.",
      },
      { status: 502 },
    );
  }
}
