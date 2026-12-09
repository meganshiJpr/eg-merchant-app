"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { formatRequestTime } from "@/utils/transaction";
import { formatServiceType } from "@/features/aeps-wallet/api";
import { ReportFilterSheet } from "@/features/reports/components/ReportFilterSheet";
import { useAepsLedger } from "@/features/aeps-wallet/hooks/useAepsLedger";

const TYPE_FILTER_OPTIONS = [
  { id: "", label: "All Types" },
  { id: "credit", label: "Credit" },
  { id: "debit", label: "Debit" },
];

export function AepsRecentTransactions({
  onSelectTransaction,
  viewAllHref = "/aeps-wallet/reports",
  refreshTrigger = 0,
}) {
  const router = useRouter();

  const {
    items: transactions,
    loading,
    loadingMore,
    error,
    hasMore,
    previousMonthsFilter,
    keyword,
    setKeyword,
    appliedFilters,
    applyFilters,
    resetFilters,
    loadMore,
    refresh,
  } = useAepsLedger({ refreshTrigger });

  // Common ReportFilterSheet states
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [selectedType, setSelectedType] = useState("");

  // Infinite scroll pagination listener matching Reports Ledger
  useEffect(() => {
    const handleScroll = () => {
      if (loading || loadingMore || !hasMore) return;
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const windowHeight = window.innerHeight;
      const fullHeight = document.documentElement.scrollHeight;
      if (scrollTop + windowHeight >= fullHeight - 120) {
        loadMore();
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [loading, loadingMore, hasMore, loadMore]);

  const handleApplyFilters = () => {
    let fromDate = "";
    let toDate = "";

    if (selectedMonth === "custom") {
      fromDate = customFrom;
      toDate = customTo;
    } else if (typeof selectedMonth === "object" && selectedMonth !== null) {
      fromDate = selectedMonth.from || "";
      toDate = selectedMonth.to || "";
    }

    applyFilters({
      from: fromDate,
      to: toDate,
      type: selectedType,
    });
    setFilterOpen(false);
  };

  const handleResetFilters = () => {
    setSelectedMonth("all");
    setCustomFrom("");
    setCustomTo("");
    setSelectedType("");
    resetFilters();
    setFilterOpen(false);
  };

  const hasActiveFilter = Boolean(
    appliedFilters.from || appliedFilters.to || appliedFilters.type
  );

  const activeFilterLabel = [
    typeof selectedMonth === "object" && selectedMonth?.label
      ? selectedMonth.label
      : appliedFilters.from || appliedFilters.to
        ? `${appliedFilters.from || "..."} to ${appliedFilters.to || "..."}`
        : "",
    appliedFilters.type ? appliedFilters.type.toUpperCase() : "",
  ]
    .filter(Boolean)
    .join(" • ");

  const getServiceIcon = (serviceType, isCredit) => {
    const t = String(serviceType || "").toLowerCase();

    if (t.includes("refund") || t.includes("add") || t.includes("fund")) {
      return (
        <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-700 shrink-0">
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 7L17 17M17 17H7M17 17V7" />
          </svg>
        </div>
      );
    }

    if (t.includes("withdrawal")) {
      return (
        <div className="w-9 h-9 rounded-xl bg-primary-soft border border-primary/20 flex items-center justify-center text-primary shrink-0">
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        </div>
      );
    }

    if (t.includes("settlement")) {
      return (
        <div className="w-9 h-9 rounded-xl bg-violet-soft border border-violet/20 flex items-center justify-center text-violet shrink-0">
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2">
            <rect x="2" y="5" width="20" height="14" rx="2" />
            <line x1="2" y1="10" x2="22" y2="10" />
          </svg>
        </div>
      );
    }

    if (isCredit) {
      return (
        <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600 shrink-0">
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 7L17 17M17 17H7M17 17V7" />
          </svg>
        </div>
      );
    }

    return (
      <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200/80 flex items-center justify-center text-rose-600 shrink-0">
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 17L17 7M17 7H7M17 7V17" />
        </svg>
      </div>
    );
  };

  return (
    <div>
      {/* Title */}
      <div className="flex items-center justify-between px-1 mb-2">
        <h2 className="text-[14px] font-bold text-text-1 tracking-tight">
          Recent Transactions
        </h2>
      </div>

      {/* Search Input Box + Filter Button */}
      <div className="flex items-center gap-2 mb-3">
        <div className="relative flex-1">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search Order ID, service, amount..."
            className="w-full h-11 rounded-xl border border-border bg-surface pl-9 pr-8 text-[12.5px] outline-none focus:border-primary shadow-2xs transition"
          />
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          {keyword && (
            <button
              type="button"
              onClick={() => setKeyword("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-3 hover:text-text-1 text-xs p-1"
            >
              ✕
            </button>
          )}
        </div>

        {/* Filter Trigger Button */}
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          className={`relative flex h-11 w-11 flex-none items-center justify-center rounded-xl border transition active:scale-95 shadow-2xs ${
            hasActiveFilter
              ? "bg-primary-soft border-primary text-primary"
              : "border-border bg-surface text-text-2 hover:bg-surface-2"
          }`}
          aria-label="Filter transactions"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
            <path d="M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z" />
          </svg>
          {hasActiveFilter && (
            <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary" />
          )}
        </button>
      </div>

      {/* Active Filter Indicator Badge */}
      {hasActiveFilter && (
        <div className="mb-3 flex items-center justify-between text-[11px] bg-primary-soft/50 border border-primary/20 rounded-lg py-1.5 px-2.5">
          <span className="text-primary font-medium truncate max-w-[240px]">
            Filtered by: <strong className="font-semibold">{activeFilterLabel}</strong>
          </span>
          <button
            type="button"
            onClick={handleResetFilters}
            className="text-primary font-bold hover:underline ml-2"
          >
            Reset
          </button>
        </div>
      )}

      {/* List Container */}
      <div className="rounded-2xl border border-border bg-surface shadow-[0_4px_16px_rgba(0,0,0,0.03)] divide-y divide-border overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <span className="h-7 w-7 animate-spin rounded-full border-3 border-border border-t-primary" />
            <span className="mt-2.5 text-[12.5px] font-medium text-text-2">
              Loading ledger transactions...
            </span>
          </div>
        ) : error ? (
          <div className="py-8 px-4 text-center space-y-2.5">
            <p className="text-[12.5px] font-semibold text-rose-600">{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="rounded-xl bg-primary px-4 py-2 text-[12px] font-bold text-white shadow-xs active:scale-95 transition"
            >
              Try Again
            </button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <div className="w-10 h-10 mx-auto rounded-full bg-surface-2 flex items-center justify-center text-text-3">
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
            </div>
            <div className="text-text-2 text-[12.5px] font-semibold">
              No matching transactions found
            </div>
            <p className="text-[11px] text-text-3 max-w-[220px] mx-auto">
              No transactions match your search or filter criteria.
            </p>
            {(hasActiveFilter || keyword) && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[11.5px] font-bold text-primary hover:underline pt-1"
              >
                Reset All Filters
              </button>
            )}
          </div>
        ) : (
          transactions.map((tx, idx) => {
            const isCredit = String(tx.type || "").toLowerCase() === "credit";
            const serviceLabel =
              formatServiceType(tx.service_type) || (isCredit ? "Credit" : "Debit");
            const dateLabel = tx.created_at
              ? formatRequestTime(tx.created_at)
              : `${tx.date || ""} ${tx.time || ""}`.trim();

            return (
              <div
                key={`${tx.order_id || "ledger"}-${idx}`}
                onClick={() => onSelectTransaction && onSelectTransaction(tx)}
                className="flex items-center justify-between p-3.5 hover:bg-surface-2/60 active:bg-surface-2 transition cursor-pointer"
              >
                {/* Left: Icon + Service Type + CR/DR + Order ID & Date */}
                <div className="flex items-center gap-3 min-w-0">
                  {getServiceIcon(tx.service_type, isCredit)}
                  <div className="min-w-0">
                    <div className="text-[13px] font-bold text-text-1 flex items-center gap-1.5">
                      <span className="truncate">{serviceLabel}</span>
                      {isCredit ? (
                        <span className="text-[9.5px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-1.5 py-0.2 rounded shrink-0">
                          CR
                        </span>
                      ) : (
                        <span className="text-[9.5px] font-bold text-rose-700 bg-rose-50 border border-rose-200/60 px-1.5 py-0.2 rounded shrink-0">
                          DR
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] text-text-3 mt-0.5 truncate">
                      <span className="font-mono">{tx.order_id}</span>
                      {dateLabel ? ` • ${dateLabel}` : ""}
                    </div>
                  </div>
                </div>

                {/* Right: Amount + Closing Balance */}
                <div className="text-right flex-none ml-2">
                  <div
                    className={`mono text-[14px] font-extrabold ${
                      isCredit ? "text-emerald-700" : "text-rose-600"
                    }`}
                  >
                    {isCredit ? "+" : "-"}₹{tx.amount ?? 0}
                  </div>
                  {/* {tx.closing_balance !== undefined && (
                    <div className="text-[10.5px] font-medium text-text-3 mt-0.5">
                      Bal: ₹{tx.closing_balance ?? 0}
                    </div>
                  )} */}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Loading / Load More + View All */}
      {loadingMore && (
        <div className="flex items-center justify-center py-3 gap-2 text-text-3">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-border border-t-primary" />
          <span className="text-[12px] font-medium">Loading more transactions...</span>
        </div>
      )}

      <div className="pt-3 flex flex-wrap items-center justify-center gap-2.5">
        {!loading && hasMore && !loadingMore && (
          <button
            type="button"
            onClick={loadMore}
            className="rounded-xl border border-primary/30 bg-primary-soft px-5 py-2 text-[12.5px] font-bold text-primary hover:bg-primary hover:text-white active:scale-95 transition"
          >
            Load More
          </button>
        )}

        {/* <button
          type="button"
          onClick={() => router.push(viewAllHref)}
          className="rounded-xl border border-border bg-surface px-6 py-2 text-[12.5px] font-bold text-text-2 shadow-2xs hover:border-primary hover:text-primary active:scale-95 transition"
        >
          View All Transactions
        </button> */}
      </div>

      {/* Common Filter Modal Sheet (Reused from Reports) */}
      <ReportFilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        showCategories={false}
        showStatus={true}
        statusTabLabel="Transaction Type"
        statuses={TYPE_FILTER_OPTIONS}
        monthsFilter={previousMonthsFilter}
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
        selectedStatus={selectedType}
        onStatusChange={setSelectedType}
        customFrom={customFrom}
        onCustomFromChange={setCustomFrom}
        customTo={customTo}
        onCustomToChange={setCustomTo}
        onReset={handleResetFilters}
        onApply={handleApplyFilters}
      />
    </div>
  );
}
