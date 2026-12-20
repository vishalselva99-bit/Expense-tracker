"use client";

import {
  ArrowLeftRight,
  ArrowRight,
  CircleHelp,
  MoreHorizontal,
  Sparkles,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { defaultUserName, type DashboardPage } from "./types";

export function Greeting({ userName }: { userName: string }) {
  const hour = new Date().getHours();
  const salutation = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div>
      <p className="text-[13px] text-[#8a9690]">{salutation}, {userName}</p>
      <h1 className="mt-1 text-[25px] font-semibold tracking-[-0.8px] text-[#202b27]">
        Your money, at a glance
      </h1>
    </div>
  );
}

export function Sidebar({
  activePage,
  setActivePage,
  mobileOpen,
  closeMobile,
  userName,
}: {
  activePage: DashboardPage;
  setActivePage: (page: DashboardPage) => void;
  mobileOpen: boolean;
  closeMobile: () => void;
  userName: string;
}) {
  const initials = userName === defaultUserName
    ? "U"
    : userName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <>
      {mobileOpen && (
        <button
          aria-label="Close navigation"
          className="fixed inset-0 z-30 bg-black/30 lg:hidden"
          onClick={closeMobile}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-[#edf0ed] bg-white px-5 transition-transform lg:static lg:z-auto lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[84px] items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e8f4ec] text-[#35866b]">
            <Wallet size={19} strokeWidth={2.2} />
          </div>
          <span className="text-[17px] font-semibold tracking-[-0.5px]">pennywise</span>
          <button
            aria-label="Close navigation"
            className="ml-auto rounded-lg p-2 text-[#89948e] lg:hidden"
            onClick={closeMobile}
          >
            <X size={18} />
          </button>
        </div>

        <div className="mt-7">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[1.4px] text-[#a2aaa5]">
            Workspace
          </p>
          <nav className="space-y-1">
            <button
              onClick={() => {
                setActivePage("Overview");
                closeMobile();
              }}
              className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] font-medium transition ${
                activePage === "Overview"
                  ? "bg-[#eaf4ed] text-[#36795f]"
                  : "text-[#76817b] hover:bg-[#f6f8f6] hover:text-[#29352f]"
              }`}
            >
              <TrendingUp size={17} />
              Overview
            </button>
            <button
              onClick={() => {
                setActivePage("Transactions");
                closeMobile();
              }}
              className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] font-medium transition ${
                activePage === "Transactions"
                  ? "bg-[#eaf4ed] text-[#36795f]"
                  : "text-[#76817b] hover:bg-[#f6f8f6] hover:text-[#29352f]"
              }`}
            >
              <ArrowLeftRight size={17} />
              Transactions
            </button>
          </nav>
        </div>

        <div className="mt-auto pb-5">
          <div className="mb-5 rounded-xl bg-[#f5f8f5] p-4">
            <div className="mb-2 flex items-center gap-2 text-[#47836a]">
              <Sparkles size={15} />
              <span className="text-[11px] font-semibold">A little tip</span>
            </div>
            <p className="text-[11px] leading-[1.65] text-[#76817b]">
              Small, regular check-ins can make a big difference to your finances.
            </p>
          </div>
          <button className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-[13px] text-[#76817b] hover:bg-[#f6f8f6]">
            <CircleHelp size={17} />
            Help &amp; support
            <ArrowRight className="ml-auto" size={14} />
          </button>
          <div className="mt-4 flex items-center gap-3 border-t border-[#edf0ed] pt-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f2e7dc] text-xs font-semibold text-[#86684e]">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold">{userName}</p>
              <p className="text-[10px] text-[#929c96]">Personal account</p>
            </div>
            <button aria-label="Account options" className="text-[#929c96]">
              <MoreHorizontal size={18} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
