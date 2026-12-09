  "use client";

import { useEffect, useState } from "react";
import { formatRequestTime } from "@/utils/transaction";
import { formatServiceType } from "@/features/aeps-wallet/api";
import { useToast } from "@/components/ui/Toast";

export function AepsTransactionDetailModal({
  transaction,
  open,
  onClose,
}) {
  const toast = useToast((t) => t.show);
  const [copiedKey, setCopiedKey] = useState(null);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open || !transaction) return null;
 
  const rawStatus = String(transaction.status || "SUCCESS").toUpperCase();
  const isSuccess = rawStatus === "SUCCESS" || rawStatus === "SUCCESSFUL";
  const isPending = rawStatus === "PENDING" || rawStatus === "PROCESSING";
  const isCredit = String(transaction.type || "").toLowerCase() === "credit";
  const serviceDisplay =
    formatServiceType(transaction.service_type) || transaction.type || "AEPS";
  const formattedDate = transaction.created_at
    ? formatRequestTime(transaction.created_at)
    : `${transaction.date || ""}${transaction.time ? ` at ${transaction.time}` : ""}`;
  const closingBalance =
    transaction.closing_balance ?? transaction.balance_amount;

  const handleCopy = (text, key) => {
    if (!text) return;
    navigator.clipboard.writeText(String(text));
    setCopiedKey(key);
    toast("Copied to clipboard!");
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  console.log("transaction details------------------",transaction)
  const commissionData = (() => {
  try {
    const data = transaction?.commission_data;

    if (Array.isArray(data)) return data;
    if (typeof data === "string") return JSON.parse(data);

    return [];
  } catch (error) {
    console.error("Commission data parsing error:", error);
    return [];
  }
})();

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden
      />

      {/* Modal / Bottom Sheet */}
      <div className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-app md:max-w-2xl lg:max-w-2xl rounded-t-3xl bg-surface border-t border-border shadow-2xl p-5 max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom-6 duration-200">
        {/* Top drag bar / close */}
        <div className="flex items-center justify-between border-border">
          <div className="text-[13px] font-bold text-text-3 uppercase tracking-wider">
            Transaction Details
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-text-3 hover:text-text-1 transition active:scale-90"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2.5">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

   
{/* Combined Transaction Information + Commission Breakdown */}
<div className="rounded-2xl border border-border bg-surface-2/60 p-4 mt-5 space-y-4 text-[13px]">

  {/* ========== TRANSACTION INFORMATION ========== */}

  <div className="space-y-3">

    {/* Service */}
    <div className="flex items-center justify-between gap-3">
      <span className="text-text-3">Service</span>
      <span className="font-bold text-text-1">
        {serviceDisplay}
      </span>
    </div>

    {/* Credit / Debit Type */}
    {(transaction.type === "credit" || transaction.type === "debit") && (
      <div className="flex items-center justify-between">
        <span className="text-text-3">Type</span>
        <span className={`font-bold uppercase ${
          isCredit ? "text-emerald-700" : "text-rose-600"
        }`}>
          {transaction.type}
        </span>
      </div>
    )}

    {/* Order ID */}
    <div className="flex items-center justify-between gap-2">
      <span className="text-text-3 shrink-0">Order ID</span>

      <div className="flex items-center gap-1.5 font-mono font-semibold text-text-1 min-w-0">
        <span className="truncate">
          {transaction.order_id || transaction.id || "-"}
        </span>

        <button
          type="button"
          onClick={() => handleCopy(
            transaction.order_id || transaction.id,
            "order_id"
          )}
          className="text-primary hover:opacity-80 p-0.5 shrink-0"
          title="Copy Order ID"
        >
          {copiedKey === "order_id" ? (
            <span className="text-[10px] text-primary font-bold">✓</span>
          ) : (
            <svg viewBox="0 0 24 24"
              className="w-3.5 h-3.5 fill-none stroke-current"
              strokeWidth="2">
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          )}
        </button>
      </div>
    </div>

    {/* Bank RRN */}
    {transaction.rrn && (
      <div className="flex items-center justify-between gap-2">
        <span className="text-text-3">Bank RRN</span>

        <div className="flex items-center gap-1.5 font-mono font-semibold text-text-1">
          <span>{transaction.rrn}</span>

          <button
            type="button"
            onClick={() => handleCopy(transaction.rrn, "rrn")}
            className="text-primary hover:opacity-80 p-0.5"
            title="Copy RRN"
          >
            {copiedKey === "rrn" ? (
              <span className="text-[10px] text-primary font-bold">✓</span>
            ) : (
              <svg viewBox="0 0 24 24"
                className="w-3.5 h-3.5 fill-none stroke-current"
                strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            )}
          </button>
        </div>
      </div>
    )}

    {/* Bank Name */}
    {transaction.bank_name && (
      <div className="flex items-center justify-between gap-2">
        <span className="text-text-3">Bank Name</span>
        <span className="font-semibold text-text-1 text-right">
          {transaction.bank_name}
        </span>
      </div>
    )}

    {/* Aadhaar */}
    {(transaction.aadhaar_number || transaction.aadhaar) && (
      <div className="flex items-center justify-between gap-2">
        <span className="text-text-3">Aadhaar (Masked)</span>
        <span className="font-mono font-semibold text-text-1">
          {transaction.aadhaar_number || transaction.aadhaar}
        </span>
      </div>
    )}

    {/* Customer Mobile */}
    {transaction.customer_mobile && (
      <div className="flex items-center justify-between gap-2">
        <span className="text-text-3">Customer Mobile</span>
        <span className="font-semibold text-text-1">
          {transaction.customer_mobile}
        </span>
      </div>
    )}

    {/* Account Number */}
    {transaction.account_number && (
      <div className="flex items-center justify-between">
        <span className="text-text-3">Bank Account</span>
        <span className="font-mono font-semibold text-text-1">
          {transaction.account_number}
        </span>
      </div>
    )}

    {/* Opening Balance */}
    {transaction.opening_balance !== undefined && (
      <div className="flex items-center justify-between">
        <span className="text-text-3">Opening Balance</span>
        <span className="font-mono font-semibold text-text-1">
          ₹{transaction.opening_balance ?? 0}
        </span>
      </div>
    )}

    {/* Closing Balance */}
    {closingBalance !== undefined && (
      <div className="flex items-center justify-between">
        <span className="text-text-3">Closing Balance</span>
        <span className="font-mono font-bold text-primary">
          ₹{closingBalance ?? 0}
        </span>
      </div>
    )}

    {/* Commission Earned */}
    {Number(transaction.commission) > 0 && (
      <div className="flex items-center justify-between">
        <span className="text-text-3">Commission Earned</span>
        <span className="font-mono font-bold text-primary">
          +₹{transaction.commission}
        </span>
      </div>
    )}

    {/* Provider */}
    {transaction.provider_name && (
      <div className="flex items-center justify-between">
        <span className="text-text-3">Provider</span>
        <span className="font-semibold text-text-1">
          {transaction.provider_name}
        </span>
      </div>
    )}

    {/* Shop */}
    {transaction.shop_name && (
      <div className="flex items-center justify-between">
        <span className="text-text-3">Shop</span>
        <span className="font-semibold text-text-1">
          {transaction.shop_name}
        </span>
      </div>
    )}

    {/* Narration */}
    {transaction.narration && (
      <div className="pt-2 border-t border-border text-[11.5px] text-text-3">
        <span className="font-semibold text-text-2">Remark: </span>
        {transaction.narration}
      </div>
    )}

  </div>

  {/* ========== COMMISSION BREAKDOWN ========== */}

  
          {/* Commission Records */}
          {commissionData.length > 0 && (
            <>
              <div className="border-t border-border" />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-text-1">Commission Breakdown</h3>
                  <span className="text-[11px] font-semibold text-primary">
                    {commissionData.length} Records
                  </span>
                </div>

                <div className="space-y-2">
                  {commissionData.map((entry, index) => {
                    const type = entry.type?.toLowerCase();
                    const statusStyle =
                      entry.status === "success" || entry.status === "approved"
                        ? "bg-green-500/10 text-green-600 border-green-500/20"
                        : entry.status === "pending"
                          ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                          : "bg-red-500/10 text-red-500 border-red-500/20";

                    return (
                      <div key={index} className="rounded-xl border border-border px-2 py-2">
                        {/* Line 1 */}
                        <div className="flex items-center justify-between gap-2">
                          {/* <span className="text-sm font-semibold capitalize text-text-1">
                            {type}
                          </span> */}
                          {/* <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${statusStyle}`}>
                            {entry.status}
                          </span> */}
                        </div>

                        {/* Line 2 */}
                        <div className="space-y-1.5 border-border/70  text-xs">

                          {/* Transaction */}
                          {type === "transaction" && (
                            <div className="flex items-center justify-between">
                              <span className="text-text-3">Amount</span>
                              <span className="font-semibold text-text-1">
                                ₹{entry.amount}
                              </span>
                            </div>
                          )}

                          {/* Charge */}
                          {type === "charge" && (
                            <>
                              <div className="flex items-center justify-between">
                                <span className="text-text-3">Charge</span>
                                <span className="font-semibold text-text-1">
                                  ₹{entry.charge}
                                </span>
                              </div>

                              <div className="flex items-center justify-between">
                                <span className="text-text-3">GST</span>
                                <span className="font-semibold text-text-1">
                                  ₹{entry.gst}
                                </span>
                              </div>
                            </>
                          )}

                          {/* Commission */}
                          {type === "commission" && (
                            <>
                              <div className="flex items-center justify-between">
                                <span className="text-text-3">Commission</span>
                                <span className="font-semibold text-text-1">
                                  ₹{entry.commission}
                                </span>
                              </div>

                              <div className="flex items-center justify-between">
                                <span className="text-text-3">TDS</span>
                                <span className="font-semibold text-text-1">
                                  ₹{entry.tds}
                                </span>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}


</div>


        {/* Action Buttons */}
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 rounded-xl bg-surface hover:bg-surface-2 border border-border py-2.5 text-[13px] font-bold text-text-1 active:scale-95 transition shadow-2xs"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="2">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            <span>Print Receipt</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center rounded-xl bg-primary hover:opacity-90 py-2.5 text-[13px] font-bold text-white active:scale-95 transition shadow-xs"
          >
            Close
          </button>
        </div>
      </div>
    </>
  );
}
