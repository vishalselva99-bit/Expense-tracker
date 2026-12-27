import Link from "next/link";
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  LineChart,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { ThemePreferenceToggle } from "./theme-preference-toggle";

export default function HomePage() {
  return (
    <main className="finance-tool-page min-h-screen overflow-hidden bg-[#f7f8f6] text-[#202b27]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Pennywise home">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e8f4ec] text-[#35866b]">
            <Wallet size={19} />
          </span>
          <span className="text-[17px] font-semibold tracking-[-0.5px]">Pennywise</span>
        </Link>
        <ThemePreferenceToggle />
      </header>

      <section className="mx-auto max-w-7xl px-5 pb-4 pt-2 sm:px-8 sm:pb-6 sm:pt-3 lg:px-12">
        <div className="relative isolate overflow-hidden rounded-[28px] bg-[#202b27] px-6 py-6 text-white shadow-[0_24px_70px_rgba(32,43,39,0.14)] sm:px-10 sm:py-7 lg:px-12 lg:py-8">
          <div aria-hidden="true" className="absolute -right-16 -top-28 -z-10 h-80 w-80 rounded-full border border-white/10 sm:right-0 sm:top-[-9rem] sm:h-[30rem] sm:w-[30rem]" />
          <div aria-hidden="true" className="absolute right-10 top-10 -z-10 h-48 w-48 rounded-full bg-[#378466]/20 blur-3xl sm:right-28 sm:top-16 sm:h-64 sm:w-64" />
          <div className="relative z-10 max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[1.2px] text-white/75">
              <span className="h-1.5 w-1.5 rounded-full bg-[#9dd2b2]" />
              Your money, made simpler
            </p>
            <h1 className="mt-3 max-w-4xl text-[32px] font-semibold leading-[1.08] tracking-[-1.2px] sm:text-[40px] sm:tracking-[-1.8px]">
              Make your next money move{" "}
              <span className="text-[#9dd2b2]">with confidence.</span>
            </h1>
            <p className="mt-3 max-w-2xl text-[12px] leading-5 text-white/70 sm:text-[13px]">
              Track spending, plan loan repayments, convert currencies, and
              explore Indian stocks with simple tools in one place.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link
                href="#tools"
                className="group inline-flex h-11 items-center gap-2 rounded-xl bg-[#378466] px-4 text-[12px] font-semibold text-white transition hover:bg-[#2c7256]"
              >
                Choose a tool
                <ArrowDownRight size={15} className="transition group-hover:translate-y-0.5" />
              </Link>
              <span className="inline-flex items-center gap-2 text-[10px] text-white/65">
                <ShieldCheck size={14} className="text-[#9dd2b2]" />
                No account required · Your data stays in this browser
              </span>
            </div>
          </div>
        </div>
      </section>

      <section id="tools" className="mx-auto max-w-7xl scroll-mt-6 px-5 pb-10 pt-3 sm:px-8 sm:pb-14 lg:px-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[1.3px] text-[#47836a]">
              Pick a tool
            </p>
            <h2 className="mt-1.5 text-[24px] font-semibold tracking-[-0.8px] sm:text-[28px]">
              What would you like to do?
            </h2>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Link
            href="/expense"
            className="group flex min-h-[230px] flex-col rounded-2xl border border-[#e7ece8] bg-white p-5 transition hover:-translate-y-1 hover:border-[#c9dfd0] hover:shadow-[0_18px_40px_rgba(32,43,39,0.08)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eaf4ed] text-[#408467]">
                <Wallet size={21} />
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-[1px] text-[#929c96]">
                Track
              </span>
            </div>
            <h3 className="mt-5 text-[17px] font-semibold">Expense tracker</h3>
            <p className="mt-2 text-[12px] leading-5 text-[#929c96]">
              Record income and spending, organize transactions, and see your month at a glance.
            </p>
            <span className="mt-auto inline-flex items-center gap-2 pt-5 text-[11px] font-semibold text-[#47836a]">
              Open tracker <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
              <ArrowUpRight size={14} className="ml-auto text-[#a0a9a4] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#35866b]" />
            </span>
          </Link>
          <Link
            href="/emi-calculator"
            className="group flex min-h-[230px] flex-col rounded-2xl border border-[#e7ece8] bg-white p-5 transition hover:-translate-y-1 hover:border-[#c9dfd0] hover:shadow-[0_18px_40px_rgba(32,43,39,0.08)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#f0eef9] text-[#8177ae]">
                <Calculator size={21} />
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-[1px] text-[#929c96]">
                Plan
              </span>
            </div>
            <h3 className="mt-5 text-[17px] font-semibold">EMI calculator</h3>
            <p className="mt-2 text-[12px] leading-5 text-[#929c96]">
              Estimate monthly payments, compare extra-payment plans, and see your payoff date.
            </p>
            <span className="mt-auto inline-flex items-center gap-2 pt-5 text-[11px] font-semibold text-[#47836a]">
              Plan a loan <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
              <ArrowUpRight size={14} className="ml-auto text-[#a0a9a4] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#35866b]" />
            </span>
          </Link>
          <Link
            href="/currency-converter"
            className="group flex min-h-[230px] flex-col rounded-2xl border border-[#e7ece8] bg-white p-5 transition hover:-translate-y-1 hover:border-[#c9dfd0] hover:shadow-[0_18px_40px_rgba(32,43,39,0.08)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eaf4ed] text-[#408467]">
                <ArrowLeftRight size={21} />
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-[1px] text-[#929c96]">
                Convert
              </span>
            </div>
            <h3 className="mt-5 text-[17px] font-semibold">Currency converter</h3>
            <p className="mt-2 text-[12px] leading-5 text-[#929c96]">
              Convert INR, USD, EUR, and other currencies using daily exchange rates.
            </p>
            <span className="mt-auto inline-flex items-center gap-2 pt-5 text-[11px] font-semibold text-[#47836a]">
              Convert currencies <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
              <ArrowUpRight size={14} className="ml-auto text-[#a0a9a4] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#35866b]" />
            </span>
          </Link>
          <Link
            href="/stock-analysis"
            className="group flex min-h-[230px] flex-col rounded-2xl border border-[#e7ece8] bg-white p-5 transition hover:-translate-y-1 hover:border-[#c9dfd0] hover:shadow-[0_18px_40px_rgba(32,43,39,0.08)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eaf4ed] text-[#408467]">
                <LineChart size={21} />
              </span>
              <span className="text-[9px] font-semibold uppercase tracking-[1px] text-[#929c96]">
                Explore
              </span>
            </div>
            <h3 className="mt-5 text-[17px] font-semibold">Stock analysis</h3>
            <p className="mt-2 text-[12px] leading-5 text-[#929c96]">
              Review Indian stock closing prices, technical indicators, charts, and recent news.
            </p>
            <span className="mt-auto inline-flex items-center gap-2 pt-5 text-[11px] font-semibold text-[#47836a]">
              Analyze a stock <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
              <ArrowUpRight size={14} className="ml-auto text-[#a0a9a4] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#35866b]" />
            </span>
          </Link>
        </div>
      </section>

      <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-[10px] text-[#a1aaa5] sm:px-8 lg:px-12">
        <span>© {new Date().getFullYear()} Pennywise</span>
        <span>Simple tools for clearer money decisions.</span>
      </footer>
    </main>
  );
}
