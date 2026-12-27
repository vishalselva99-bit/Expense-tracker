"use client";

import Link from "next/link";
import {
  CalendarDays,
  ChevronDown,
  ChevronRight,
  House,
  Menu,
  Plus,
  Settings,
} from "lucide-react";
import type { DashboardPage } from "./types";

export function DashboardHeader({
  activePage,
  dateRangeLabel,
  showDateFilter,
  showPreferences,
  onOpenNavigation,
  onOpenDateFilter,
  onOpenPreferences,
  onAddTransaction,
}: {
  activePage: DashboardPage;
  dateRangeLabel: string;
  showDateFilter: boolean;
  showPreferences: boolean;
  onOpenNavigation: () => void;
  onOpenDateFilter: () => void;
  onOpenPreferences: () => void;
  onAddTransaction: () => void;
}) {
  return (
    <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-[#edf0ed] bg-[#f7f8f6]/95 px-5 backdrop-blur sm:px-8 lg:px-10">
      <div className="flex items-center gap-3">
        <button aria-label="Open navigation" onClick={onOpenNavigation} className="rounded-lg p-2 text-[#66726b] hover:bg-white lg:hidden">
          <Menu size={19} />
        </button>
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[11px]">
          <Link
            href="/"
            aria-label="Home"
            title="Home"
            className="flex shrink-0 items-center gap-1.5 rounded-lg py-2 font-medium text-[#76817b] transition hover:text-[#35866b]"
          >
            <House size={15} />
            <span className="hidden sm:inline">Home</span>
          </Link>
          <ChevronRight size={12} aria-hidden="true" className="shrink-0 text-[#c0c7c2]" />
          <span className="hidden items-center gap-2 text-[#9aa39e] sm:inline-flex">
            <span>Expense tracker</span>
            <ChevronRight size={12} aria-hidden="true" className="shrink-0 text-[#c0c7c2]" />
          </span>
          <span aria-current="page" className="truncate font-medium text-[#59655e]">
            {activePage}
          </span>
        </nav>
      </div>
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          aria-label="Filter by created date"
          aria-haspopup="dialog"
          aria-expanded={showDateFilter}
          title="Filter transactions by created date"
          onClick={onOpenDateFilter}
          className="flex items-center gap-2 rounded-lg border border-[#e9ede9] bg-white px-2.5 py-2 text-[10px] text-[#77827c] hover:border-[#d9e3dc] hover:text-[#4f6257] sm:px-3"
        >
          <CalendarDays size={13} className="shrink-0 text-[#8d9992]" />
          <span className="hidden sm:inline">{dateRangeLabel}</span>
          <span className="sr-only sm:hidden">{dateRangeLabel}</span>
          <ChevronDown size={12} className="hidden text-[#a3aca6] sm:block" />
        </button>
        <button
          aria-label="Preferences"
          aria-haspopup="dialog"
          aria-expanded={showPreferences}
          title="Preferences"
          onClick={onOpenPreferences}
          className="flex items-center gap-2 rounded-lg border border-[#e9ede9] bg-white p-2 text-[#87928b] hover:text-[#56635b]"
        >
          <Settings size={16} />
          <span className="hidden text-[11px] font-medium sm:inline">Preferences</span>
        </button>
        <button
          onClick={onAddTransaction}
          className="flex h-9 items-center gap-1.5 rounded-lg bg-[#378466] px-3 text-[11px] font-medium text-white shadow-sm transition hover:bg-[#2d7257] sm:px-3.5"
        >
          <Plus size={15} /> <span className="hidden sm:inline">Add transaction</span><span className="sm:hidden">Add</span>
        </button>
      </div>
    </header>
  );
}
