"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, Calculator, IndianRupee } from "lucide-react";
import { useState } from "react";

type RepaymentMode = "annual-extra-emi" | "monthly-increase";

type RepaymentSchedule = {
  months: number;
  totalInterest: number;
  totalPayment: number;
};

function formatRupees(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function calculateRepaymentSchedule(
  principal: number,
  monthlyRate: number,
  regularPayment: number,
  extraPaymentForMonth: (month: number) => number,
): RepaymentSchedule | null {
  let balance = principal;
  let totalInterest = 0;
  let month = 0;

  while (balance > 0.005 && month < 40 * 12) {
    month += 1;
    const interest = balance * monthlyRate;
    const amountDue = balance + interest;
    const scheduledPayment = regularPayment + extraPaymentForMonth(month);

    if (
      !Number.isFinite(interest) ||
      !Number.isFinite(amountDue) ||
      !Number.isFinite(scheduledPayment)
    ) {
      return null;
    }

    totalInterest += interest;
    balance = Math.max(0, amountDue - Math.min(amountDue, scheduledPayment));
  }

  if (balance > 0.005 || !Number.isFinite(totalInterest)) return null;

  const totalPayment = principal + totalInterest;
  return Number.isFinite(totalPayment)
    ? { months: month, totalInterest, totalPayment }
    : null;
}

function formatDuration(months: number) {
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;
  const parts = [];

  if (years > 0) parts.push(`${years} ${years === 1 ? "year" : "years"}`);
  if (remainingMonths > 0) {
    parts.push(`${remainingMonths} ${remainingMonths === 1 ? "month" : "months"}`);
  }

  return parts.length > 0 ? parts.join(" ") : "0 months";
}

function getLocalDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateInput(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(year, month - 1, day);

  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
}

function addMonthsToDate(date: Date, months: number) {
  const targetMonth = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDayOfTargetMonth = new Date(
    targetMonth.getFullYear(),
    targetMonth.getMonth() + 1,
    0,
  ).getDate();
  targetMonth.setDate(Math.min(date.getDate(), lastDayOfTargetMonth));
  return targetMonth;
}

function getPaymentNumberOnOrAfterDate(firstPaymentDate: Date, effectiveDate: Date) {
  if (effectiveDate < firstPaymentDate) return null;

  const monthsBetween =
    (effectiveDate.getFullYear() - firstPaymentDate.getFullYear()) * 12 +
    effectiveDate.getMonth() -
    firstPaymentDate.getMonth();
  const paymentDateInSameMonth = addMonthsToDate(firstPaymentDate, monthsBetween);
  const paymentNumber = monthsBetween + 1;

  return paymentDateInSameMonth < effectiveDate
    ? paymentNumber + 1
    : paymentNumber;
}

function formatPaymentDate(date: Date | null) {
  return date
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date)
    : "—";
}

export default function EmiCalculatorPage() {
  const [loanAmount, setLoanAmount] = useState("2500000");
  const [annualInterestRate, setAnnualInterestRate] = useState("8.5");
  const [tenureYears, setTenureYears] = useState("20");
  const [firstEmiDate, setFirstEmiDate] = useState(() =>
    getLocalDateInputValue(new Date()),
  );
  const [increaseStartDate, setIncreaseStartDate] = useState("");
  const [repaymentMode, setRepaymentMode] = useState<RepaymentMode>("annual-extra-emi");
  const [extraMonthlyAmount, setExtraMonthlyAmount] = useState("2000");
  const [extraEmisPerYear, setExtraEmisPerYear] = useState(1);

  const principal = Number(loanAmount);
  const annualRate = Number(annualInterestRate);
  const years = Number(tenureYears);
  const isValid =
    loanAmount.trim() !== "" &&
    annualInterestRate.trim() !== "" &&
    tenureYears.trim() !== "" &&
    Number.isFinite(principal) &&
    principal > 0 &&
    Number.isFinite(annualRate) &&
    annualRate >= 0 &&
    annualRate <= 100 &&
    Number.isInteger(years) &&
    years >= 1 &&
    years <= 40;

  const months = isValid ? years * 12 : 0;
  const monthlyRate = isValid ? annualRate / 1200 : 0;
  const emi = !isValid
    ? 0
    : monthlyRate === 0
      ? principal / months
      : (principal * monthlyRate) / -Math.expm1(-months * Math.log1p(monthlyRate));
  const hasValidEmi = isValid && Number.isFinite(emi);
  const baseSchedule = hasValidEmi
    ? calculateRepaymentSchedule(principal, monthlyRate, emi, () => 0)
    : null;
  const isCalculationValid = hasValidEmi && baseSchedule !== null;
  const parsedExtraMonthlyAmount = Number(extraMonthlyAmount);
  const isExtraMonthlyAmountValid =
    extraMonthlyAmount.trim() !== "" &&
    Number.isFinite(parsedExtraMonthlyAmount) &&
    parsedExtraMonthlyAmount >= 0;
  const parsedFirstEmiDate = parseDateInput(firstEmiDate);
  const parsedIncreaseStartDate = parseDateInput(increaseStartDate || firstEmiDate);
  const monthlyIncreaseStartPayment =
    parsedFirstEmiDate && parsedIncreaseStartDate
      ? getPaymentNumberOnOrAfterDate(parsedFirstEmiDate, parsedIncreaseStartDate)
      : null;
  const scenarioSchedule =
    isCalculationValid &&
    (repaymentMode === "annual-extra-emi" ||
      (isExtraMonthlyAmountValid && monthlyIncreaseStartPayment !== null))
      ? calculateRepaymentSchedule(
          principal,
          monthlyRate,
          emi,
          (month) =>
            repaymentMode === "annual-extra-emi"
              ? month % (12 / extraEmisPerYear) === 0
                ? emi
                : 0
              : monthlyIncreaseStartPayment !== null &&
                  month >= monthlyIncreaseStartPayment
                ? parsedExtraMonthlyAmount
                : 0,
        )
      : null;
  const baseFinalPaymentDate =
    baseSchedule && parsedFirstEmiDate
        ? addMonthsToDate(parsedFirstEmiDate, baseSchedule.months - 1)
        : null;
  const scenarioFinalPaymentDate =
    scenarioSchedule && parsedFirstEmiDate
        ? addMonthsToDate(parsedFirstEmiDate, scenarioSchedule.months - 1)
        : null;
  const monthsSaved =
    baseSchedule && scenarioSchedule
      ? Math.max(0, baseSchedule.months - scenarioSchedule.months)
      : 0;
  const interestSaved =
    baseSchedule && scenarioSchedule
      ? Math.max(0, baseSchedule.totalInterest - scenarioSchedule.totalInterest)
      : 0;
  const principalShare =
    baseSchedule && baseSchedule.totalPayment > 0
      ? (principal / baseSchedule.totalPayment) * 100
      : 0;
  const interestShare =
    baseSchedule && baseSchedule.totalPayment > 0
      ? (baseSchedule.totalInterest / baseSchedule.totalPayment) * 100
      : 0;
  const largestPaymentComponent = Math.max(
    principal,
    baseSchedule?.totalInterest ?? 0,
  );
  const principalBarHeight =
    largestPaymentComponent > 0 ? (principal / largestPaymentComponent) * 100 : 0;
  const interestBarHeight =
    largestPaymentComponent > 0
      ? ((baseSchedule?.totalInterest ?? 0) / largestPaymentComponent) * 100
      : 0;

  return (
    <main className="finance-tool-page min-h-screen bg-[#f7f8f6] text-[#202b27]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
        <Link href="/" className="flex items-center gap-2 text-[12px] font-medium text-[#76817b] transition hover:text-[#35866b]">
          <ArrowLeft size={16} />
          All tools
        </Link>
        <Link href="/expense" className="text-[11px] font-semibold text-[#47836a] transition hover:text-[#27694f]">
          Expense tracker <ArrowRight size={14} className="ml-1 inline" />
        </Link>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-5 sm:px-8 sm:pb-20 sm:pt-10 lg:px-10">
        <div className="max-w-2xl">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f0eef9] text-[#8177ae]">
            <Calculator size={20} />
          </span>
          <p className="mt-5 text-[10px] font-semibold uppercase tracking-[1.3px] text-[#8177ae]">Loan planning</p>
          <h1 className="mt-2 text-[34px] font-semibold tracking-[-1.4px] sm:text-[42px]">
            EMI calculator
          </h1>
          <p className="mt-3 text-[13px] leading-6 text-[#76817b]">
            Estimate your EMI, then see how extra payments can shorten your loan and reduce interest.
          </p>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_0.9fr]">
          <section className="rounded-2xl border border-[#edf0ed] bg-white p-5 sm:p-7">
            <h2 className="text-[15px] font-semibold">Loan details</h2>
            <p className="mt-1 text-[11px] text-[#929c96]">Change these example values to match your loan.</p>

            <div className="mt-6 space-y-5">
              <label className="block">
                <span className="mb-2 block text-[11px] font-medium text-[#65716a]">Loan amount</span>
                <span className="flex h-12 items-center gap-2 rounded-lg border border-[#e7ebe7] px-3 focus-within:border-[#83b69a]">
                  <IndianRupee size={15} className="text-[#929c96]" />
                  <input
                    aria-label="Loan amount in rupees"
                    type="number"
                    min="1"
                    step="1000"
                    inputMode="decimal"
                    value={loanAmount}
                    onChange={(event) => setLoanAmount(event.target.value)}
                    className="w-full bg-transparent text-[13px] outline-none"
                  />
                </span>
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-[11px] font-medium text-[#65716a]">Interest rate (per year)</span>
                  <span className="flex h-12 items-center gap-2 rounded-lg border border-[#e7ebe7] px-3 focus-within:border-[#83b69a]">
                    <input
                      aria-label="Annual interest rate percentage"
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      inputMode="decimal"
                      value={annualInterestRate}
                      onChange={(event) => setAnnualInterestRate(event.target.value)}
                      className="w-full bg-transparent text-[13px] outline-none"
                    />
                    <span className="text-[12px] text-[#929c96]">%</span>
                  </span>
                </label>

                <label className="block">
                  <span className="mb-2 block text-[11px] font-medium text-[#65716a]">Loan tenure (years)</span>
                  <input
                    aria-label="Loan tenure in years"
                    type="number"
                    min="1"
                    max="40"
                    step="1"
                    inputMode="numeric"
                    value={tenureYears}
                    onChange={(event) => setTenureYears(event.target.value)}
                    className="h-12 w-full rounded-lg border border-[#e7ebe7] bg-transparent px-3 text-[13px] outline-none focus:border-[#83b69a]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-2 block text-[11px] font-medium text-[#65716a]">
                  First EMI payment date
                </span>
                <input
                  aria-label="First EMI payment date"
                  type="date"
                  value={firstEmiDate}
                  onChange={(event) => setFirstEmiDate(event.target.value)}
                  className="h-12 w-full rounded-lg border border-[#e7ebe7] bg-transparent px-3 text-[13px] outline-none focus:border-[#83b69a]"
                />
                {!parsedFirstEmiDate && (
                  <span role="alert" className="mt-2 block text-[11px] text-[#b85e54]">
                    Choose a valid first EMI date to see the estimated final payment date.
                  </span>
                )}
              </label>

              {!isValid && (
                <p role="alert" className="rounded-lg bg-[#fff1ef] px-3 py-2 text-[11px] text-[#b85e54]">
                  Enter a loan amount above zero, an interest rate from 0% to 100%, and a whole-number tenure from 1 to 40 years.
                </p>
              )}
              {isValid && !baseSchedule && (
                <p role="alert" className="rounded-lg bg-[#fff1ef] px-3 py-2 text-[11px] text-[#b85e54]">
                  These loan values are too large to calculate reliably.
                </p>
              )}
            </div>
          </section>

          <section aria-live="polite" className="rounded-2xl bg-[#202b27] p-5 text-white sm:p-7">
            <p className="text-[11px] font-medium text-white/65">Estimated monthly EMI</p>
            <p className="mt-2 text-[34px] font-semibold tracking-[-1.2px] sm:text-[40px]">
              {isCalculationValid ? formatRupees(emi) : "—"}
            </p>
            <p className="mt-2 text-[11px] text-white/65">
              {isCalculationValid ? `For ${months} monthly payments` : "Update the loan details to see your estimate."}
            </p>

            <div className="mt-7 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-white/10 p-4">
                <p className="text-[10px] text-white/65">Total interest</p>
                <p className="mt-2 text-[15px] font-semibold">
                  {baseSchedule ? formatRupees(baseSchedule.totalInterest) : "—"}
                </p>
              </div>
              <div className="rounded-xl bg-white/10 p-4">
                <p className="text-[10px] text-white/65">Total payment</p>
                <p className="mt-2 text-[15px] font-semibold">
                  {baseSchedule ? formatRupees(baseSchedule.totalPayment) : "—"}
                </p>
              </div>
            </div>

            <div className="mt-3 rounded-xl bg-white/10 p-4">
              <p className="text-[10px] text-white/65">Estimated final EMI date</p>
              <p className="mt-2 text-[15px] font-semibold">
                {formatPaymentDate(baseFinalPaymentDate)}
              </p>
            </div>

            {baseSchedule && (
              <div className="mt-6 rounded-xl bg-white/10 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[11px] font-medium">Principal vs interest</h2>
                  <span className="text-[9px] text-white/60">Total repayment</span>
                </div>
                <div
                  role="img"
                  aria-label={`Principal ${formatRupees(principal)}, ${principalShare.toFixed(1)} percent. Interest ${formatRupees(baseSchedule.totalInterest)}, ${interestShare.toFixed(1)} percent.`}
                  className="mt-4 grid grid-cols-2 gap-4"
                >
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] text-white/70">{principalShare.toFixed(1)}%</span>
                    <div className="mt-2 flex h-32 w-full items-end justify-center rounded-lg bg-white/10 px-3">
                      <div
                        aria-hidden="true"
                        className="w-12 max-w-full rounded-t-md bg-[#35866b] transition-[height]"
                        style={{ height: `${principalBarHeight}%` }}
                      />
                    </div>
                    <span className="mt-2 text-[10px] font-medium">Principal</span>
                    <span className="mt-1 text-center text-[10px] text-white/70">
                      {formatRupees(principal)}
                    </span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-[10px] text-white/70">{interestShare.toFixed(1)}%</span>
                    <div className="mt-2 flex h-32 w-full items-end justify-center rounded-lg bg-white/10 px-3">
                      <div
                        aria-hidden="true"
                        className="w-12 max-w-full rounded-t-md bg-[#edc8af] transition-[height]"
                        style={{ height: `${interestBarHeight}%` }}
                      />
                    </div>
                    <span className="mt-2 text-[10px] font-medium">Interest</span>
                    <span className="mt-1 text-center text-[10px] text-white/70">
                      {formatRupees(baseSchedule.totalInterest)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#edf0ed] bg-white p-5 sm:p-7">
            <h2 className="text-[15px] font-semibold">Extra repayment option</h2>
            <p className="mt-1 text-[11px] text-[#929c96]">
              Choose how you want to pay down the loan faster.
            </p>
            <div role="group" aria-label="Extra repayment option" className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-[#f3f5f3] p-1">
              <button
                type="button"
                aria-pressed={repaymentMode === "annual-extra-emi"}
                onClick={() => setRepaymentMode("annual-extra-emi")}
                className={`rounded-md px-2 py-2.5 text-[10px] font-medium transition sm:text-[11px] ${repaymentMode === "annual-extra-emi" ? "bg-white text-[#397d5e] shadow-sm" : "text-[#76817b]"}`}
              >
                1 extra EMI per year
              </button>
              <button
                type="button"
                aria-pressed={repaymentMode === "monthly-increase"}
                onClick={() => setRepaymentMode("monthly-increase")}
                className={`rounded-md px-2 py-2.5 text-[10px] font-medium transition sm:text-[11px] ${repaymentMode === "monthly-increase" ? "bg-white text-[#397d5e] shadow-sm" : "text-[#76817b]"}`}
              >
                Increase monthly EMI
              </button>
            </div>

            {repaymentMode === "annual-extra-emi" ? (
              <div className="mt-4">
                <label className="block">
                  <span className="mb-2 block text-[11px] font-medium text-[#65716a]">
                    Extra EMIs per year
                  </span>
                  <select
                    aria-label="Extra EMIs per year"
                    value={extraEmisPerYear}
                    onChange={(event) => setExtraEmisPerYear(Number(event.target.value))}
                    className="h-11 w-full rounded-lg border border-[#e7ebe7] bg-white px-3 text-[12px] text-[#56625b] outline-none focus:border-[#83b69a]"
                  >
                    {Array.from({ length: 12 }, (_, index) => index + 1).map((count) => (
                      <option key={count} value={count}>
                        {count} {count === 1 ? "extra EMI" : "extra EMIs"}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="mt-3 rounded-lg bg-[#f7f8f6] px-3 py-3 text-[11px] leading-5 text-[#76817b]">
                  Each extra payment equals one regular EMI. Multiple payments are spaced evenly through the year.
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <label className="block">
                  <span className="mb-2 block text-[11px] font-medium text-[#65716a]">
                    Extra amount paid each month
                  </span>
                  <span className="flex h-11 items-center gap-2 rounded-lg border border-[#e7ebe7] px-3 focus-within:border-[#83b69a]">
                    <IndianRupee size={14} className="text-[#929c96]" />
                    <input
                      aria-label="Extra amount paid each month"
                      type="number"
                      min="0"
                      step="100"
                      inputMode="decimal"
                      value={extraMonthlyAmount}
                      onChange={(event) => setExtraMonthlyAmount(event.target.value)}
                      className="w-full bg-transparent text-[12px] outline-none"
                    />
                  </span>
                </label>
                <label className="block">
                  <span className="mb-2 block text-[11px] font-medium text-[#65716a]">
                    Increase start date
                  </span>
                  <input
                    aria-label="EMI increase start date"
                    type="date"
                    min={firstEmiDate || undefined}
                    value={increaseStartDate || firstEmiDate}
                    onChange={(event) => setIncreaseStartDate(event.target.value)}
                    className="h-11 w-full rounded-lg border border-[#e7ebe7] bg-transparent px-3 text-[12px] outline-none focus:border-[#83b69a]"
                  />
                  <span className="mt-2 block text-[10px] leading-4 text-[#929c96]">
                    The increase applies from the first scheduled EMI on or after this date.
                  </span>
                </label>
              </div>
            )}

            {repaymentMode === "monthly-increase" && !isExtraMonthlyAmountValid && (
              <p role="alert" className="mt-3 text-[11px] text-[#b85e54]">
                Enter an extra monthly amount of zero or more.
              </p>
            )}
            {repaymentMode === "monthly-increase" &&
              parsedFirstEmiDate &&
              parsedIncreaseStartDate &&
              monthlyIncreaseStartPayment === null && (
                <p role="alert" className="mt-3 text-[11px] text-[#b85e54]">
                  Choose an increase start date on or after the first EMI payment date.
                </p>
              )}
            {isCalculationValid &&
              (repaymentMode === "annual-extra-emi" || isExtraMonthlyAmountValid) &&
              !scenarioSchedule && (
                <p role="alert" className="mt-3 text-[11px] text-[#b85e54]">
                  This extra payment is too large to calculate reliably.
                </p>
              )}
          </section>

          <section aria-live="polite" className="rounded-2xl border border-[#edf0ed] bg-white p-5 sm:p-7">
            <h2 className="text-[15px] font-semibold">Impact of extra payments</h2>
            <p className="mt-1 text-[11px] text-[#929c96]">
              Compared with making only your regular EMI payments.
            </p>
            {scenarioSchedule ? (
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#f7f8f6] p-4">
                  <p className="text-[10px] text-[#929c96]">New payoff time</p>
                  <p className="mt-2 text-[14px] font-semibold">
                    {formatDuration(scenarioSchedule.months)}
                  </p>
                  <p className="mt-1 text-[10px] text-[#929c96]">
                    Final EMI: {formatPaymentDate(scenarioFinalPaymentDate)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#f7f8f6] p-4">
                  <p className="text-[10px] text-[#929c96]">Time saved</p>
                  <p className="mt-2 text-[14px] font-semibold text-[#47836a]">
                    {formatDuration(monthsSaved)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#f7f8f6] p-4">
                  <p className="text-[10px] text-[#929c96]">Interest saved</p>
                  <p className="mt-2 text-[14px] font-semibold text-[#47836a]">
                    {formatRupees(interestSaved)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#f7f8f6] p-4">
                  <p className="text-[10px] text-[#929c96]">New total interest</p>
                  <p className="mt-2 text-[14px] font-semibold">
                    {formatRupees(scenarioSchedule.totalInterest)}
                  </p>
                </div>
              </div>
            ) : (
              <p className="mt-5 rounded-lg bg-[#f7f8f6] px-3 py-3 text-[11px] text-[#929c96]">
                Enter valid loan and extra payment details to see the savings estimate.
              </p>
            )}
          </section>
        </div>

        <p className="mt-5 max-w-3xl text-[10px] leading-5 text-[#929c96]">
          Estimates use monthly interest and space yearly extra EMIs evenly through the year. Actual lender calculations, fees, and payment schedules may differ.
        </p>
      </section>
    </main>
  );
}
