"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { SubHeader } from "@/components/ui/SubHeader";
import { ReportHeaderFilterBar } from "@/features/reports/components/ReportHeaderFilterBar";
import { ReportFilterSheet } from "@/features/reports/components/ReportFilterSheet";
import { AepsTransactionDetailModal } from "@/features/aeps-wallet/components/AepsTransactionDetailModal";
import { formatServiceType } from "@/features/aeps-wallet/api";
import { useAepsTransactions } from "@/features/aeps-wallet/hooks/useAepsTransactions";
import { formatRequestTime, getDateRange } from "@/utils/transaction";

const DATE_TABS = [
  { id: "all", label: "All" },
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7days", label: "Last 7 Days" },
  { id: "30days", label: "Last 30 Days" },
];

const CATEGORY_TABS = [
  // { id: "all", label: "All Reports" },
  { id: "balance_enquiry", label: "Balance Enquiry" },
  { id: "mini_statement", label: "Mini Statement" },
  { id: "cash_withdrawal", label: "Cash Withdrawal" },
  { id: "cash_deposit", label: "Cash Deposit" },
  { id: "upi_cash_withdrawal", label: "UPI Cash Withdrawal" },
];

const SERVICE_CATEGORIES = [
  { id: "all", name: "All AEPS Services" },
  { id: "balance_enquiry", name: "Balance Enquiry" },
  { id: "mini_statement", name: "Mini Statement" },
  { id: "cash_withdrawal", name: "Cash Withdrawal" },
  { id: "cash_deposit", name: "Cash Deposit" },
  { id: "upi_cash_withdrawal", name: "UPI Cash Withdrawal" },
];

const STATUS_OPTIONS = [
  { id: "all", label: "All Status" },
  { id: "Initiated", label: "Initiated" },
  { id: "Pending", label: "Pending" },
  { id: "Processing", label: "Processing" },
  { id: "Success", label: "Success" },
  { id: "Failed", label: "Failed" },
  { id: "Reversed", label: "Reversed" },
];

function getStatusBadgeClass(statusRaw) {
  const s = String(statusRaw || "").trim().toUpperCase();
  if (s === "SUCCESS") {
    return "bg-emerald-50 text-emerald-700 border border-emerald-200";
  }
  if (s === "PENDING" || s === "INITIATED" || s === "PROCESSING") {
    return "bg-amber-50 text-amber-700 border border-amber-200";
  }
  if (s === "FAILED" || s === "REVERSED") {
    return "bg-rose-50 text-rose-700 border border-rose-200";
  }
  return "bg-surface-2 text-text-2 border border-border";
}

function ReportsListContent() {
  const searchParams = useSearchParams();
  const initialType = searchParams.get("type") || "all";

  const {
    items: transactions,
    loading,
    loadingMore,
    error,
    hasMore,
    activeCategory,
    selectCategory,
    previousMonthsFilter,
    shops,
    providers,
    keyword,
    setKeyword,
    appliedFilters,
    setDateRange,
    applyFilters,
    resetFilters,
    loadMore,
    refresh,
  } = useAepsTransactions({ initialType });

  // Header quick date tab state
  const [dateTab, setDateTab] = useState("all");

  // Advanced Filter Sheet local draft states (applied only on Apply)
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [sheetCategory, setSheetCategory] = useState("all");
  const [sheetStatus, setSheetStatus] = useState("all");
  const [sheetShopId, setSheetShopId] = useState("");
  const [sheetProviderId, setSheetProviderId] = useState("");

  // Selected Transaction for Detail Modal
  const [selectedTx, setSelectedTx] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);

  // Infinite scroll pagination listener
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

  const handleOpenFilterSheet = () => {
    setSheetCategory(activeCategory || "all");
    setSheetStatus(appliedFilters.status || "all");
    setSheetShopId(appliedFilters.shop_id || "");
    setSheetProviderId(appliedFilters.provider_id || "");
    setFilterSheetOpen(true);
  };

  const handleApplySheetFilters = () => {
    let fromDate = "";
    let toDate = "";

    if (selectedMonth === "custom") {
      fromDate = customFrom;
      toDate = customTo;
    } else if (typeof selectedMonth === "object" && selectedMonth !== null) {
      fromDate = selectedMonth.from || "";
      toDate = selectedMonth.to || "";
    }

    if (fromDate || toDate) {
      setDateTab("custom");
    } else {
      setDateTab("all");
    }

    applyFilters({
      from: fromDate,
      to: toDate,
      category: sheetCategory,
      status: sheetStatus,
      shop_id: sheetShopId,
      provider_id: sheetProviderId,
    });
    setFilterSheetOpen(false);
  };

  const handleResetFilters = () => {
    setDateTab("all");
    setCustomFrom("");
    setCustomTo("");
    setSelectedMonth("all");
    setSheetCategory("all");
    setSheetStatus("all");
    setSheetShopId("");
    setSheetProviderId("");
    resetFilters();
    setFilterSheetOpen(false);
  };

  const handleRowClick = (tx) => {
    setSelectedTx(tx);
    setDetailModalOpen(true);
  };

  const hasActiveFilters = Boolean(
    keyword.trim() ||
      dateTab !== "all" ||
      activeCategory !== "all" ||
      appliedFilters.from ||
      appliedFilters.to ||
      appliedFilters.status ||
      appliedFilters.shop_id ||
      appliedFilters.provider_id
  );

  return (
    <div className="min-h-screen bg-page pb-24 max-w-app md:max-w-2xl lg:max-w-2xl mx-auto text-text-1">
      {/* SubHeader with Back Button */}
      <SubHeader title="AEPS & Settlement Reports" backHref="/aeps-wallet" showImg={false} />

      <div className="p-4 space-y-3.5">
        {/* Search + Filter Button + Quick Date Tabs */}
        <ReportHeaderFilterBar
          keyword={keyword}
          onKeywordChange={setKeyword}
          placeholder="Search Order ID, RRN, Mobile..."
          onFilterClick={handleOpenFilterSheet}
          activeDateTab={dateTab}
          onDateTabChange={handleDateTabChange}
          dateTabs={DATE_TABS}
        />

        {/* Service Category Pills */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {CATEGORY_TABS.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => selectCategory(cat.id)}
              className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition ${
                activeCategory === cat.id
                  ? "bg-primary text-white shadow-2xs"
                  : "bg-surface border border-border text-text-3 hover:text-text-1"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Results Counter & Active Filters Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11.5px] text-text-3">
              <span>
                {loading
                  ? "Loading AEPS transactions..."
                  : `Showing ${transactions.length} transaction${transactions.length === 1 ? "" : "s"}`}
              </span>

              <div className="flex items-center gap-2.5">
                {appliedFilters.status && (
                  <span className="rounded-md bg-surface-2 px-2 py-0.5 text-[10.5px] font-semibold text-text-2">
                    Status: {appliedFilters.status}
                  </span>
                )}
                {appliedFilters.shop_id && (
                  <span className="rounded-md bg-surface-2 px-2 py-0.5 text-[10.5px] font-semibold text-text-2">
                    Shop #{appliedFilters.shop_id}
                  </span>
                )}
                {appliedFilters.provider_id && (
                  <span className="rounded-md bg-surface-2 px-2 py-0.5 text-[10.5px] font-semibold text-text-2">
                    Provider #{appliedFilters.provider_id}
                  </span>
                )}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="font-semibold text-primary hover:underline"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>

            {/* Loading State */}
            {loading ? (
              <div className="space-y-2.5">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-border bg-surface p-3.5 animate-pulse space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="h-4 w-36 rounded bg-surface-2" />
                      <div className="h-4 w-20 rounded bg-surface-2" />
                    </div>
                    <div className="h-3 w-48 rounded bg-surface-2" />
                    <div className="pt-2 border-t border-border flex items-center justify-between">
                      <div className="h-3 w-32 rounded bg-surface-2" />
                      <div className="h-5 w-16 rounded-full bg-surface-2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : error ? (
              /* Error State */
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
            ) : transactions.length === 0 ? (
              /* Empty State */
              <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl bg-surface border border-border p-6">
                <div className="w-12 h-12 rounded-full bg-surface-2 flex items-center justify-center text-text-3 mb-2">
                  <svg viewBox="0 0 24 24" className="w-6 h-6 fill-none stroke-current" strokeWidth="2">
                    <circle cx="11" cy="11" r="8" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                </div>
                <h4 className="text-[14px] font-bold text-text-1">No Transactions Found</h4>
                <p className="text-[12px] text-text-3 mt-1 max-w-[240px]">
                  Try adjusting your search keyword, date range, or clearing active filters.
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="mt-4 rounded-xl bg-primary px-4 py-2 text-[12px] font-bold text-white shadow-xs hover:opacity-90 transition"
                  >
                    Clear All Filters
                  </button>
                )}
              </div>
            ) : (
              /* Transactions List */
              <div className="space-y-2.5">
                {transactions.map((tx, idx) => {
                  const txKey =
                    tx.id || tx.order_id || tx.txid || tx.txn_id || `aeps-tx-${idx}`;
                  const orderId =
                    tx.order_id || tx.txid || tx.txn_id || tx.transaction_id || tx.id || "—";
                  const serviceLabel =
                    formatServiceType(tx.service_type || tx.service || tx.txn_type) ||
                    tx.service_name ||
                    tx.type ||
                    "AEPS Transaction";
                  const rawDateTime = tx.created_at || tx.date_time || tx.request_time;
                  const formattedTime = rawDateTime
                    ? formatRequestTime(rawDateTime)
                    : [tx.date, tx.time].filter(Boolean).join(" • ");
                  const amountVal = tx.amount ?? tx.txn_amount ?? 0;
                  const statusLabel = tx.status || tx.txn_status || "Pending";
                  const ledgerType = String(tx.type || "").toLowerCase();
                  const showCreditPill =
                    ledgerType === "credit" || tx.is_credit === true;
                  const showDebitPill =
                    ledgerType === "debit" || tx.is_credit === false;

                  const subDetailPrimary =
                    tx.bank_name ||
                    tx.shop_name ||
                    tx.customer_name ||
                    tx.mobile ||
                    tx.customer_mobile ||
                    "";
                  const rrnVal = tx.rrn || tx.bank_rrn || tx.utr || "";

                  return (
                    <div
                      key={txKey}
                      onClick={() => handleRowClick(tx)}
                      className="rounded-2xl border border-border bg-surface p-3.5 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-md hover:border-primary/40 transition cursor-pointer active:scale-[0.99]"
                    >
                      {/* Top row: Service Type + Order ID + Amount */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-bold text-text-1 flex items-center gap-1.5">
                            <span className="truncate">{serviceLabel}</span>
                            {showCreditPill && (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                                CR
                              </span>
                            )}
                            {showDebitPill && (
                              <span className="text-[10px] font-bold text-slate-600 bg-surface-2 px-1.5 py-0.5 rounded">
                                DR
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-text-3 mt-0.5 font-mono truncate">
                            ID: {orderId}
                            {formattedTime ? ` • ${formattedTime}` : ""}
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="mono text-[15px] font-extrabold text-text-1">
                           {
                            amountVal > 0 && (`₹${amountVal}`)
                           }
                          </div>
                        </div>
                      </div>

                      {/* Bottom row: Bank / RRN & Status Badge */}
                      <div className="pt-2 border-border flex items-center justify-between gap-2 text-[11.5px] text-text-3">
                        <div className="truncate max-w-[220px]">
                          {subDetailPrimary ? (
                            <span className="font-semibold text-text-2">{tx.shop_name}</span>
                          ) : (
                            <span className="text-text-3">AEPS Service</span>
                          )}
                        </div>
                        

                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold capitalize shrink-0 ${getStatusBadgeClass(
                            statusLabel
                          )}`}
                        >
                          {statusLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-text-3 font-mono">
                        {rrnVal && (
                            <span className="font-mono text-text-3"> RRN: {rrnVal}</span>
                          )}
                        </div>
                    </div>
                  );
                })}

                {/* Load More / Pagination Footer */}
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
      </div>

      {/* Advanced Filter Sheet */}
      <ReportFilterSheet
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        showCategories={true}
        showStatus={true}
        showShopProvider={true}
        shops={shops}
        providers={providers}
        selectedShopId={sheetShopId}
        onShopChange={setSheetShopId}
        selectedProviderId={sheetProviderId}
        onProviderChange={setSheetProviderId}
        categories={SERVICE_CATEGORIES}
        statuses={STATUS_OPTIONS}
        monthsFilter={previousMonthsFilter}
        selectedCategory={sheetCategory}
        onCategoryChange={setSheetCategory}
        selectedStatus={sheetStatus}
        onStatusChange={setSheetStatus}
        selectedMonth={selectedMonth}
        onMonthChange={setSelectedMonth}
        customFrom={customFrom}
        onCustomFromChange={setCustomFrom}
        customTo={customTo}
        onCustomToChange={setCustomTo}
        onReset={handleResetFilters}
        onApply={handleApplySheetFilters}
      />

      {/* Detailed Transaction Popup Modal */}
      <AepsTransactionDetailModal
        open={detailModalOpen}
        transaction={selectedTx}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedTx(null);
        }}
      />
    </div>
  );
}

export default function AepsReportsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-page flex items-center justify-center max-w-app mx-auto">
          <span className="h-8 w-8 animate-spin rounded-full border-3 border-border border-t-primary" />
        </div>
      }
    >
      <ReportsListContent />
    </Suspense>
  );
}
