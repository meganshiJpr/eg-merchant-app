"use client";

import { useRef } from "react";
import { formatServiceType } from "@/features/aeps-wallet/api";
import { useAepsPendingSettlements } from "@/features/aeps-wallet/hooks/useAepsPendingSettlements";

function getStatusBadgeClass(statusRaw) {
  const s = String(statusRaw || "").trim().toUpperCase();
  if (s === "APPROVED" || s === "SUCCESS" || s === "SETTLED") {
    return " text-emerald-700 ";
  }
  if (s === "SCHEDULED") {
    return "bg-blue-50 text-blue-700 border border-blue-200";
  }
  if (s === "PROCESSING" || s === "PENDING" || s === "INITIATED") {
    return "bg-amber-50 text-amber-800 border border-amber-200";
  }
  if (s === "FAILED" || s === "REVERSED" || s === "REJECTED") {
    return "bg-rose-50 text-rose-700 border border-rose-200";
  }
  return "bg-slate-100 text-slate-700 border border-slate-200";
}

export function AepsUpcomingSettlementsModal({
  open,
  onClose,
  pendingSettlements,
  payoutId = null,
  ledgerId = null,
  status = null,
  title = "Upcoming Settlements",
  subtitle = "Funds scheduled for bank clearance",
  bannerLabel = "Total Upcoming Settlements",
  showSummaryBanner = true,
  refreshTrigger = 0,
}) {
  const scrollContainerRef = useRef(null);

  const {
    items: settlements,
    loading,
    loadingMore,
    error,
    hasMore,
    loadMore,
    refresh,
  } = useAepsPendingSettlements({ open, payoutId, ledgerId, status, refreshTrigger });

  if (!open) return null;

  const totalUpcoming =
    pendingSettlements !== undefined
      ? pendingSettlements
      : settlements.reduce((acc, curr) => acc + Number(curr?.amount ?? 0), 0).toFixed(2);

  const handleSheetScroll = () => {
    const el = scrollContainerRef.current;
    if (!el || loading || loadingMore || !hasMore) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 80) {
      loadMore();
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs transition-opacity touch-none"
        onClick={onClose}
        aria-hidden
      />

      {/* Sheet */}
      <div
        ref={scrollContainerRef}
        onScroll={handleSheetScroll}
        className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-app md:max-w-2xl lg:max-w-2xl rounded-t-3xl bg-surface border-t border-border shadow-2xl p-5 max-h-[85vh] overflow-y-auto overscroll-contain animate-in slide-in-from-bottom-6 duration-200"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div>
            <h3 className="text-[14px] font-bold text-text-1">
              {title}
            </h3>
            <p className="text-[11px] text-text-3">
              {subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-2 text-text-3 hover:text-text-1 transition"
          >
            ✕
          </button>
        </div>

        {/* Total banner (only when enabled, e.g. Upcoming / Blocked Settlements) */}
        {showSummaryBanner && (
          <div
            className={`my-4 rounded-2xl border p-4 flex items-center justify-between ${
              status === "block"
                ? "bg-rose-50/80 border-rose-200/80"
                : "bg-amber-50/80 border-amber-200/80"
            }`}
          >
            <div>
              <div
                className={`text-[11.5px] font-semibold ${
                  status === "block" ? "text-rose-800" : "text-amber-800"
                }`}
              >
                {bannerLabel}
              </div>
              <div
                className={`mono text-[22px] font-extrabold ${
                  status === "block" ? "text-rose-950" : "text-amber-950"
                }`}
              >
                ₹{totalUpcoming}
              </div>
              <div
                className={`text-[10.5px] mt-0.5 ${
                  status === "block" ? "text-rose-700/80" : "text-amber-700/80"
                }`}
              >
                {loading
                  ? "Loading records..."
                  : `${settlements.length} record${settlements.length === 1 ? "" : "s"}`}
              </div>
            </div>
            <div
              className={`w-10 h-10 rounded-full flex items-center justify-center ${
                status === "block"
                  ? "bg-rose-100 text-rose-800"
                  : "bg-amber-100 text-amber-800"
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
          </div>
        )}

        <div className={showSummaryBanner ? "" : "mt-4"}>

        {/* Loading State */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-border bg-surface p-3.5 animate-pulse space-y-2.5"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1.5">
                    <div className="h-4 w-32 rounded bg-surface-2" />
                    <div className="h-3 w-40 rounded bg-surface-2" />
                  </div>
                  <div className="space-y-1.5 text-right">
                    <div className="h-4 w-20 rounded bg-surface-2 ml-auto" />
                    <div className="h-4 w-16 rounded bg-surface-2 ml-auto" />
                  </div>
                </div>
                <div className="h-9 rounded-xl bg-surface-2/70" />
              </div>
            ))}
          </div>
        ) : error ? (
          /* Error State */
          <div className="rounded-2xl border border-border bg-surface-2/40 p-6 text-center">
            <p className="text-[12.5px] font-semibold text-rose-600">{error}</p>
            <button
              type="button"
              onClick={refresh}
              className="mt-3 rounded-xl bg-primary px-4 py-2 text-[12px] font-bold text-white shadow-xs hover:opacity-90 transition"
            >
              Retry
            </button>
          </div>
        ) : settlements.length === 0 ? (
          /* Empty State */
          <div className="rounded-2xl border border-border bg-surface-2/40 p-6 text-center">
            <p className="text-[13px] font-bold text-text-1">No Pending Settlements</p>
            <p className="text-[11.5px] text-text-3 mt-1">
              You do not have any upcoming settlements queued right now.
            </p>
          </div>
        ) : (
          /* Settlements List */
          <div className="space-y-3">
            {settlements.map((item, idx) => {
              const itemKey = item.order_id || item.id || `pending-settlement-${idx}`;
              const serviceLabel =
                formatServiceType(item.service_type) || "Pending Settlement";
              const orderId = item.order_id || item.id || "—";
              const amountVal = item.amount ?? 0;
              const chargeVal = item.charge ?? 0;
              const commissionVal = item.commission ?? 0;
              const statusLabel = item.status || "pending";
              const itemType = item.type ? String(item.type).trim() : "";

              return (
                <div
                  key={itemKey}
                  className="rounded-2xl border border-border bg-surface p-3.5 shadow-2xs space-y-2.5"
                >
                  {/* Header of card */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-bold text-text-1 truncate">
                          {serviceLabel}
                        </span>

                        {itemType && (
                          <span className="rounded bg-surface-2 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-text-3">
                            {itemType}
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] font-mono text-text-3 mt-0.5 truncate">
                        ID: {orderId}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {/* <div className="text-[10px] font-medium capitalize text-text-3">
                        {itemType}
                      </div> */}

                      <div className="mono text-[15px] font-extrabold text-text-1">
                        ₹
                        {itemType.toLowerCase() === "transaction" && amountVal}
                        {itemType.toLowerCase() === "commission" && commissionVal}
                        {itemType.toLowerCase() === "charge" && chargeVal}
                      </div>

                      <span
                        className={`inline-block mt-0.5 px-2 py-0.5 text-[10px] font-bold uppercase ${getStatusBadgeClass(
                          statusLabel
                        )}`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Pagination Footer */}
            {loadingMore && (
              <div className="flex justify-center py-3">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-primary" />
              </div>
            )}

            {!loadingMore && hasMore && (
              <div className="pt-1 flex justify-center">
                <button
                  type="button"
                  onClick={loadMore}
                  className="rounded-xl border border-border bg-surface px-4 py-1.5 text-[12px] font-bold text-text-2 hover:bg-surface-2 transition"
                >
                  Load More
                </button>
              </div>
            )}
          </div>
        )}
        </div>

        {/* Close Button */}
        <div className="mt-5">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-xl border border-border bg-surface hover:bg-surface-2 text-text-1 font-bold text-[13px] active:scale-95 transition"
          >
            Close
          </button>
        </div>
      </div>
    </>
  );
}
