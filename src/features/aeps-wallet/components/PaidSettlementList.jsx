"use client";

import { useState, useEffect } from "react";
import { ReportHeaderFilterBar } from "@/features/reports/components/ReportHeaderFilterBar";
import { ReportFilterSheet } from "@/features/reports/components/ReportFilterSheet";
import { formatServiceType } from "@/features/aeps-wallet/api";
import { usePaidSettlements } from "@/features/aeps-wallet/hooks/usePaidSettlements";
import { formatRequestTime, getDateRange } from "@/utils/transaction";

const DATE_TABS = [
  { id: "all", label: "All" },
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7days", label: "Last 7 Days" },
  { id: "30days", label: "Last 30 Days" },
];

const SERVICE_TYPE_OPTIONS = [
  { id: "all", name: "All Service Types" },
  { id: "aeps_settlement_transaction", name: "AEPS Settlement Transaction" },
  { id: "aeps_settlement_commission", name: "AEPS Settlement Commission" },
];

const BANK_STATUS_OPTIONS = [
  { id: "all", label: "All Status" },
  { id: "Success", label: "Success" },
  { id: "Pending", label: "Pending" },
  { id: "Refunded", label: "Refunded" },
];

function getStatusBadgeClass(statusRaw) {
  const s = String(statusRaw || "").trim().toUpperCase();
  if (s === "SUCCESS") {
    return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  }
  if (s === "PENDING") {
    return "bg-amber-50 text-amber-700 border border-amber-200";
  }
  if (s === "REFUNDED" || s === "FAILED" || s === "REVERSED") {
    return "bg-rose-50 text-rose-700 border border-rose-200";
  }
  return "bg-surface-2 text-text-2 border border-border";
}

export function PaidSettlementList({
  mode = "transaction",
  onSelectItem,
}) {
  const isTransactionMode = mode === "transaction";

  const {
    items,
    loading,
    loadingMore,
    error,
    hasMore,
    previousMonthsFilter,
    keyword,
    setKeyword,
    appliedFilters,
    setDateRange,
    applyFilters,
    resetFilters,
    loadMore,
    refresh,
  } = usePaidSettlements({ mode });

  const [dateTab, setDateTab] = useState("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [sheetServiceType, setSheetServiceType] = useState("all");
  const [sheetStatus, setSheetStatus] = useState("all");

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

  const handleDateTabChange = (tabId) => {
    setDateTab(tabId);
    setSelectedMonth("all");
    setCustomFrom("");
    setCustomTo("");
    const { from, to } = getDateRange(tabId);
    setDateRange({ from, to });
  };

  const handleOpenFilter = () => {
    setSheetServiceType(appliedFilters.service_type || "all");
    setSheetStatus(appliedFilters.status || "all");
    setFilterOpen(true);
  };

  const handleApplyFilter = () => {
    let fromDate = "";
    let toDate = "";

    if (selectedMonth === "custom") {
      fromDate = customFrom;
      toDate = customTo;
    } else if (typeof selectedMonth === "object" && selectedMonth !== null) {
      fromDate = selectedMonth.from || "";
      toDate = selectedMonth.to || "";
    }

    setDateTab(fromDate || toDate ? "custom" : "all");

    applyFilters({
      from: fromDate,
      to: toDate,
      service_type: sheetServiceType,
      status: sheetStatus,
    });
    setFilterOpen(false);
  };

  const handleReset = () => {
    setDateTab("all");
    setSelectedMonth("all");
    setCustomFrom("");
    setCustomTo("");
    setSheetServiceType("all");
    setSheetStatus("all");
    resetFilters();
    setFilterOpen(false);
  };

  const hasActiveFilters = Boolean(
    keyword.trim() ||
      dateTab !== "all" ||
      appliedFilters.from ||
      appliedFilters.to ||
      appliedFilters.service_type ||
      appliedFilters.status
  );

  return (
    <div className="space-y-3.5">
      {/* Independent Search + Filter + Quick Date Tabs */}
      <ReportHeaderFilterBar
        keyword={keyword}
        onKeywordChange={setKeyword}
        placeholder={
          isTransactionMode
            ? "Search bank settlement ID, UTR..."
            : "Search wallet settlement ID..."
        }
        onFilterClick={handleOpenFilter}
        activeDateTab={dateTab}
        onDateTabChange={handleDateTabChange}
        dateTabs={DATE_TABS}
      />

      {/* Results Counter & Active Filter Badges */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11.5px] text-text-3">
        <span>
          {loading
            ? "Loading settlements..."
            : `Showing ${items.length} settlement${items.length === 1 ? "" : "s"}`}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {appliedFilters.service_type && (
            <span className="rounded-md bg-surface-2 px-2 py-0.5 text-[10.5px] font-semibold text-text-2">
              {formatServiceType(appliedFilters.service_type)}
            </span>
          )}
          {isTransactionMode && appliedFilters.status && (
            <span className="rounded-md bg-surface-2 px-2 py-0.5 text-[10.5px] font-semibold text-text-2">
              Status: {appliedFilters.status}
            </span>
          )}
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="font-semibold text-primary hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* List States */}
      {loading ? (
        <div className="space-y-2.5">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-border bg-surface p-3.5 animate-pulse space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="h-4 w-40 rounded bg-surface-2" />
                <div className="h-4 w-20 rounded bg-surface-2" />
              </div>
              <div className="h-3 w-48 rounded bg-surface-2" />
              <div className="pt-2 border-t border-border flex items-center justify-between">
                <div className="h-3 w-28 rounded bg-surface-2" />
                <div className="h-5 w-16 rounded-full bg-surface-2" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-14 text-center rounded-2xl bg-surface border border-border p-6">
          <p className="text-[13px] font-semibold text-rose-600">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="mt-3 rounded-xl bg-primary px-4 py-2 text-[12px] font-bold text-white shadow-xs hover:opacity-90 transition"
          >
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl bg-surface border border-border p-6">
          <div className="w-12 h-12 rounded-full bg-surface-2 flex items-center justify-center text-text-3 mb-2">
            <svg viewBox="0 0 24 24" className="w-6 h-6 fill-none stroke-current" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
          </div>
          <h4 className="text-[14px] font-bold text-text-1">No Paid Settlements Found</h4>
          <p className="text-[12px] text-text-3 mt-1 max-w-[240px]">
            Try adjusting your search keyword, date range, or filters.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleReset}
              className="mt-4 rounded-xl bg-primary px-4 py-2 text-[12px] font-bold text-white shadow-xs hover:opacity-90 transition"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => {
            const itemKey =
              item.id || item.order_id || item.txid || item.utr || `paid-${mode}-${idx}`;
            const orderId =
              item.order_id || item.txid || item.txn_id || item.settlement_id || item.id || "—";
            const serviceLabel =
              formatServiceType(item.service_type) ||
              item.service_name ||
              (isTransactionMode ? "Bank Settlement" : "Wallet Settlement");
            const rawDateTime = item.created_at || item.date_time || item.settled_at;
            const formattedTime = rawDateTime
              ? formatRequestTime(rawDateTime)
              : [item.date, item.time].filter(Boolean).join(" • ");
            const amountVal = item.amount ?? item.settled_amount ?? item.net_amount ?? 0;
            const statusLabel = item.status || "";
            const acHolderName = item.ac_holder;
            const subPrimary =
              item.bank_name ||
              (item.type ? String(item.type).toUpperCase() : "");
            const refCode = item.utr || item.rrn || "";
            const openingBalance = item.opening_balance;
            const closingBalance =item.closing_balance

            return (
              <div
                key={itemKey}
                onClick={() => onSelectItem && onSelectItem(item)}
                className="rounded-2xl border border-border bg-surface p-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-md hover:border-primary/40 transition cursor-pointer active:scale-[0.99] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-bold text-text-1 truncate">
                      {serviceLabel}
                    </div>
                    <div className="text-[11px] text-text-3 mt-0.5 font-mono truncate">
                      ID: {orderId}
                      {formattedTime ? ` • ${formattedTime}` : ""}
                    </div>
                    <div>
                      {acHolderName && (
                        <div className = "text-[11px] text-text-3 mt-0.5 font-mono">
                         {acHolderName}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="mono text-[15px] font-extrabold text-text-1">
                      ₹{amountVal}
                    </div>
                  </div>
                </div>

                {(subPrimary || refCode || statusLabel) && (
                  <div className="min-w-0 flex-1">
                    <div className="truncate">
                      {subPrimary ? (
                        <span className="text-xs text-text-2 font-medium">{subPrimary}</span>
                      ) : (
                        <span className="text-text-3">
                          {isTransactionMode ? "Bank Transfer" : "Wallet Transfer"}
                        </span>
                      )}

                      {refCode && (
                        <span className="font-mono text-text-3"> (Ref: {refCode})</span>
                      )}
                    </div>

                    {(item.ac_number || item.ifsc_code) && (
                      <div className="text-[11px] text-text-3 mt-1 font-mono">
                        {item.ac_number} • {item.ifsc_code}
                      </div>
                    )}

                    {/* Opening Balance */}
                    {openingBalance !== undefined && openingBalance !== null && (
                      <div className="flex items-center justify-between gap-3 mt-1 text-[11px] font-mono">
                        <span className="text-text-3">Opening Balance</span>
                        <span className="font-semibold text-text-1">
                          ₹{openingBalance}
                        </span>
                      </div>
                    )}

                    {/* Closing Balance */}
                    {closingBalance !== undefined && closingBalance !== null && (
                      <div className="flex items-center justify-between gap-3 mt-1 text-[11px] font-mono">
                        <span className="text-text-3">Closing Balance</span>
                        <span className="font-semibold text-text-1">
                          ₹{closingBalance}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {loadingMore && (
            <div className="flex justify-center py-4">
              <span className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary" />
            </div>
          )}

          {!loadingMore && hasMore && (
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={loadMore}
                className="rounded-xl border border-border bg-surface px-5 py-2 text-[12px] font-bold text-text-2 hover:bg-surface-2 transition"
              >
                Load More
              </button>
            </div>
          )}
        </div>
      )}

      {/* Independent Filter Sheet for this tab */}
      <ReportFilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        showCategories={true}
        showStatus={isTransactionMode}
        statusTabLabel="Status"
        categories={SERVICE_TYPE_OPTIONS}
        statuses={BANK_STATUS_OPTIONS}
        monthsFilter={previousMonthsFilter}
        selectedCategory={sheetServiceType}
        onCategoryChange={setSheetServiceType}
        selectedStatus={sheetStatus}
        onStatusChange={setSheetStatus}
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
        customFrom={customFrom}
        onCustomFromChange={setCustomFrom}
        customTo={customTo}
        onCustomToChange={setCustomTo}
        onReset={handleReset}
        onApply={handleApplyFilter}
      />
    </div>
  );
}
