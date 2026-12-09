"use client";

import { useState } from "react";
import { inr } from "@/utils/format";

const SETTLEMENT_TONES = {
  amber: {
    card: "border-amber-200 bg-amber-50 hover:bg-amber-100/80",
    iconBox: "bg-amber-100 text-amber-700",
    title: "text-amber-900",
    sub: "text-amber-700",
    arrow: "stroke-amber-700",
    skeleton: "bg-amber-200/70",
    amount: "text-amber-950",
  },
  rose: {
    card: "border-rose-200 bg-rose-50 hover:bg-rose-100/80",
    iconBox: "bg-rose-100 text-rose-700",
    title: "text-rose-900",
    sub: "text-rose-700",
    arrow: "stroke-rose-700",
    skeleton: "bg-rose-200/70",
    amount: "text-rose-950",
  },
};

function SettlementMiniCard({
  title,
  subtitle,
  amountLabel,
  amount,
  tone = "amber",
  loading = false,
  onClick,
  fullWidth = false,
}) {
  const styles = SETTLEMENT_TONES[tone] || SETTLEMENT_TONES.amber;

  return (
    <button
      type="button"
      onClick={onClick}
      className={`${
        fullWidth ? "w-full" : "w-[190px] max-w-[48vw] sm:w-[220px]"
      } self-start rounded-2xl border px-2.5 py-2.5 text-left shadow-2xs transition active:scale-[0.98] sm:px-3 sm:py-2 ${styles.card}`}
    >
      {/* Icon + Title + Arrow */}
      <div className="flex items-center gap-2">
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${styles.iconBox}`}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4 fill-none stroke-current"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M3 10h18M7 15h3" />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <p className={` text-[10px] font-bold leading-tight sm:text-[11.5px] ${styles.title}`}>
            {title}
          </p>
          <p className={`mt-0.5 text-[9px] sm:text-[10px] ${styles.sub}`}>
            {subtitle}
          </p>
        </div>

        <svg
          viewBox="0 0 24 24"
          className={`h-3.5 w-3.5 shrink-0 fill-none ${styles.arrow}`}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m9 18 6-6-6-6" />
        </svg>
      </div>

      {/* Label + Amount */}
      <div className="mt-2 flex items-center justify-between gap-1">
        <p className={`truncate text-[9px] font-medium sm:text-[10px] ${styles.sub}`}>
          {amountLabel}
        </p>

        {loading ? (
          <div className={`mt-1 h-5 w-16 animate-pulse rounded ${styles.skeleton}`} />
        ) : (
          <p
            className={`mono mt-0.5 text-right text-[15px] font-extrabold leading-tight sm:text-[17px] ${styles.amount}`}
          >
            ₹{inr(Number(amount) || 0)}
          </p>
        )}
      </div>
    </button>
  );
}

export function AepsWalletBalanceCard({
  balance = 0,
  settlementBalance = 0,
  blockSettlements = 0,
  blockAmount = 0,
  loading = false,
  error = "",
  onRefresh,
  onUpcomingSettlements,
  onBlockedSettlements,
  onAddFund,
  onWithdrawFund,
}) {
  const [showBalance, setShowBalance] = useState(true);

  const hasBlockAmount = Number(blockAmount) > 0;
  const hasBlockSettlements = Number(blockSettlements) > 0;

  const balanceSection = (
    <div className="min-w-auto pt-1">
      {/* Label + Controls */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="whitespace-nowrap text-[12px] font-medium tracking-wide text-text-3 sm:text-[12.5px]">
          Total Balance
        </span>

        <button
          type="button"
          onClick={() => setShowBalance(!showBalance)}
          className="shrink-0 p-0.5 text-text-3 transition hover:text-text-1"
          aria-label={showBalance ? "Hide balance" : "Show balance"}
        >
          {showBalance ? (
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current" strokeWidth="2">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
              <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          )}
        </button>
      </div>

      {/* Balance Amount - Directly Below Label */}
      <div className="mt-2">
        {loading ? (
          <div className="h-8 w-28 animate-pulse rounded-lg bg-surface-2 sm:w-36" />
        ) : (
          <>
            <div className="flex items-baseline gap-1 whitespace-nowrap">
              <span className="text-lg font-semibold text-text-1 sm:text-xl">₹</span>
              <span className="mono text-[23px] font-extrabold tracking-tight text-text-1 sm:text-[22px]">
                {showBalance ? inr(Number(balance) || 0) : "••••••"}
              </span>
            </div>

            {hasBlockAmount && (
              <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
                <span>
                  Blocked: ₹{showBalance ? inr(Number(blockAmount) || 0) : "••••••"}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );

  return (
   
<div className="relative overflow-hidden rounded-3xl border border-border bg-surface p-4 shadow-[0_4px_24px_rgba(1,18,254,0.05)] sm:p-5">

{/* Balance + Settlements Layout */}
<div className="grid grid-cols-1 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.8fr)] items-stretch gap-3 sm:gap-4">

  {/* Left: Total Balance */}
  <div className="min-w-0">
    {balanceSection}
  </div>

  {/* Right: Settlement Cards */}
  <div className={`grid min-w-0 gap-2 ${
    hasBlockSettlements ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
  }`}>

    <SettlementMiniCard
      title="Pending Settlements"
      subtitle="Awaiting settlement"
      amountLabel="Settlement Amount"
      amount={settlementBalance}
      tone="amber"
      loading={loading}
      onClick={onUpcomingSettlements || onAddFund}
      fullWidth
    />

    {hasBlockSettlements && (
      <SettlementMiniCard
        title="Blocked Settlements"
        subtitle="On hold / blocked"
        amountLabel="Blocked Amount"
        amount={blockSettlements}
        tone="rose"
        loading={loading}
        onClick={onBlockedSettlements}
        fullWidth
      />
    )}

  </div>
</div>

  {/* Error Notice */}
  {error && (
    <div className="mt-3 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-[11px] font-semibold text-rose-700">
      <span className="truncate">{error}</span>
      {typeof onRefresh === "function" && (
        <button
          type="button"
          onClick={onRefresh}
          className="ml-2 shrink-0 font-bold text-rose-800 underline"
        >
          Retry
        </button>
      )}
    </div>
  )}

  {/* Action Buttons */}
  <div className="mt-4 grid grid-cols-2 gap-2.5 border-border pt-3.5">
    <button
      type="button"
      onClick={onWithdrawFund}
      className="flex items-center justify-center gap-2 rounded-xl border border-primary/20 bg-teal-soft px-3 py-2.5 text-[12.5px] font-bold text-teal shadow-2xs transition hover:bg-primary-soft/80 active:scale-95"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 shrink-0 fill-none stroke-current"
        strokeWidth="2.2"
      >
        <path d="M12 5v14M19 12l-7 7-7-7" />
      </svg>
      <span>Withdraw Fund</span>
    </button>

    <button
      type="button"
      onClick={onAddFund}
      className="flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 text-[12.5px] font-bold text-text-2 shadow-2xs transition hover:bg-surface-2 active:scale-95"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-4 w-4 shrink-0 fill-none stroke-current"
        strokeWidth="2.2"
      >
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
      <span>Deposit / Topup</span>
    </button>
  </div>
</div>

  );
}
