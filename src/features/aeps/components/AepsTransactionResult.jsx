"use client";

import React, { useState } from "react";
import { inr, fmtDate } from "@/utils/format";
import { useRef } from "react"
import { useReactToPrint } from "react-to-print";

export default function AepsTransactionResult({
  resultData,
  service = "balance_inquiry",
  transactionContext = {},
  onNewTransaction,
}) {
  const [copiedKey, setCopiedKey] = useState("");

  // Extract raw dynamic response from API (handling array wrapping e.g. [ { ... } ] and nested 'response' key) 
  const normalizedInput = Array.isArray(resultData)
    ? (resultData[0] || {})
    : (resultData || {});

  const innerObj =
    normalizedInput?.response && typeof normalizedInput.response === "object"
      ? normalizedInput.response
      : {};
 
  // Merge outer and inner objects so all properties (status, order_id, data) are directly accessible
  const raw = {
    ...normalizedInput,
    ...innerObj,
  };

  const dataObj = innerObj?.data || raw?.data || normalizedInput?.data || {};

   const isSuccess = Boolean(
        raw?.status === true ||
        raw?.status === 1 ||
        raw?.success === true ||
        raw?.success === 1
      );
      
  const message =
    innerObj?.message ||
    raw?.message ||
    raw?.response_message ||
    (isSuccess ? "Transaction Completed Successfully" : "Transaction Failed");

  // Dynamic Order ID from root or nested data
  const orderId =
    innerObj?.order_id ||
    raw?.order_id ||
    dataObj?.order_id ||
    dataObj?.merchantTransactionId ||
    dataObj?.fpTransactionId ||
    transactionContext?.orderId ||
    "N/A";

  // Dynamic Bank RRN: bankRRN in general AEPS, rrn in mini_statement
  const rrn =
    dataObj?.bankRRN ||
    dataObj?.rrn ||
    dataObj?.bank_rrn ||
    innerObj?.rrn ||
    raw?.rrn ||
    "N/A";

  // Merchant Transaction ID / FP Txn ID
  const merchantTxnId =
    dataObj?.merchantTransactionId ||
    dataObj?.fpTransactionId ||
    "";

  // Dynamic Balance Amount: balanceAmount in general AEPS, balance__amount in mini_statement
  const balanceAmount =
    dataObj?.balanceAmount ??
    dataObj?.balance__amount ??
    dataObj?.balance_amount ??
    dataObj?.account_balance ??
    raw?.balance_amount ??
    0;

  // Mini statement list (takes live response array)
  const miniStatement = Array.isArray(dataObj?.mini_statement)
    ? dataObj.mini_statement
    : Array.isArray(raw?.mini_statement)
    ? raw.mini_statement
    : Array.isArray(dataObj?.statement)
    ? dataObj.statement
    : [];

  // Contextual data from live form inputs
  const bankName =
    transactionContext?.bankName ||
    transactionContext?.bank?.name ||
    transactionContext?.bank?.bankName ||
    "Bank Account";

  const aadhaarNumber = transactionContext?.aadhaarNumber
    ? `XXXX XXXX ${String(transactionContext.aadhaarNumber).slice(-4)}`
    : "XXXX XXXX ----";

  const mobileNumber = transactionContext?.mobileNumber
    ? `+91 ${transactionContext.mobileNumber}`
    : "N/A";

  const transactedAmount =
    transactionContext?.amount ||
    dataObj?.transactionAmount ||
    dataObj?.amount ||
    0;

  const isAmountService =
    service === "cash_withdrawal" ||
    service === "cash_deposit" ||
    service === "aadhaar_pay" ||
    service === "upicashwithdrawal";

  const isUpiWithdrawal = service === "upicashwithdrawal";

  const isMiniStatement =
    service === "mini_statement" ||
    (miniStatement && miniStatement.length > 0 && service !== "balance_inquiry");

  const formattedTime = fmtDate(new Date());

  function handleCopy(text, key) {
    if (!text) return;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(String(text));
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 2000);
    }
  }

const receiptRef = useRef(null);

const handlePrint = useReactToPrint({
  contentRef: receiptRef,
  documentTitle: "Transaction Receipt",
});

  return (
    <div className="mx-auto max-w-xl md:max-w-2xl lg:max-w-2xl p-2 sm:p-4 md:p-0 lg:p-0">
      <div
        ref={receiptRef}
        className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl shadow-slate-100 print:shadow-none print:border-slate-300"
      >

        {/* Top Header Section: Clean Status Badge & Message (No redundant service title) */}
        <div className="relative bg-gradient-to-b from-slate-50/90 to-white p-6 sm:p-8 text-center border-b border-slate-100">
          {/* Primary Hero Metric */}
          <div className="mt-4">
            {isAmountService ? (
              <div>
                {/* Success Tick */}
                <span className="mt-2 inline-flex h-12 w-12 lg:h-20 lg:w-20 md:h-20 md:w-20 items-center justify-center rounded-full lg:mb-3 md:mb-3 bg-emerald-100/80 text-emerald-600">
                  <svg
                    viewBox="0 0 24 24"
                    className="h-8 w-8 lg:h-11 lg:w-11 md:h-11 md:w-11 fill-none stroke-current"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 13l4 4L19 7" />
                  </svg>
                </span>

                <p className="text-[11px] md:text-[13px] lg:text-[13px] font-medium uppercase tracking-wider text-slate-400">
                  Transaction Amount
                </p>

                <div className="mt-1 flex items-baseline justify-center gap-0.5 text-3xl sm:text-4xl font-extrabold text-slate-900">
                  <span className="text-2xl font-semibold text-slate-400">₹</span>
                  <span>{inr(Number(transactedAmount) || 0)}</span>
                </div>
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 mt-2 text-sm font-semibold text-emerald-600">
                  {message}
                </span>
              </div>
            ) : (
              <div>
                <p className="text-[11px] md:text-[13px] lg:text-[13px] md:font-semibold lg:font-semibold font-medium uppercase tracking-wider text-slate-400">
                  Available Account Balance
                </p>
                <div className="mt-1 flex items-baseline justify-center gap-0.5 text-3xl sm:text-4xl font-extrabold text-emerald-600">
                  <span className="text-2xl md:text-3xl lg:text-3xl text-emerald-500/70 font-semibold">₹</span>
                  <span>{inr(Number(balanceAmount) || 0)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Transaction Details Card */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5">
            <h4 className="text-xs md:text-[16px] lg:text-[16px] font-bold uppercase tracking-wider text-slate-500 mb-3">
              Transaction Details
            </h4>

            <div className="divide-y divide-slate-200/60 text-xs">
              {/* Bank Name */}
              {!isUpiWithdrawal && (
                <div className="flex items-center justify-between py-2 md:text-[15px] lg:text-[15px]">
                  <span className="text-slate-500 font-medium">Bank</span>
                  <span className="font-semibold text-slate-900 text-right">
                    {bankName}
                  </span>
                </div>
              )}

              {/* Account Balance (shown if amount service with balance, since hero shows amount) */}
              {isAmountService && !isUpiWithdrawal && (
                <div className="flex items-center justify-between py-2 md:text-[15px] lg:text-[15px]">
                  <span className="text-slate-500 font-medium">Remaining Balance</span>
                  <span className="font-bold text-emerald-600">
                    ₹{inr(Number(balanceAmount) || 0)}
                  </span>
                </div>
              )}

              {/* Order ID */}
              <div className="flex items-center justify-between py-2 md:text-[15px] lg:text-[15px]">
                <span className="text-slate-500 font-medium">Order ID</span>
                <div className="flex items-center gap-1.5 font-mono text-slate-800">
                  <span>{orderId}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(orderId, "orderId")}
                    className="p-1 text-slate-400 hover:text-[#0112FE] transition cursor-pointer print:hidden"
                    title="Copy Order ID"
                  >
                    {copiedKey === "orderId" ? (
                      <span className="text-[10px] text-emerald-600 font-sans font-bold">Copied</span>
                    ) : (
                      <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Bank RRN */}
              <div className="flex items-center justify-between py-2 md:text-[15px] lg:text-[15px]">
                <span className="text-slate-500 font-medium">Bank RRN</span>
                <div className="flex items-center gap-1.5 font-mono text-slate-800">
                  <span>{rrn}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(rrn, "rrn")}
                    className="p-1 text-slate-400 hover:text-[#0112FE] transition cursor-pointer print:hidden"
                    title="Copy RRN"
                  >
                    {copiedKey === "rrn" ? (
                      <span className="text-[10px] text-emerald-600 font-sans font-bold">Copied</span>
                    ) : (
                      <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                        <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Merchant Transaction Reference (if present and distinct) */}
              {merchantTxnId && merchantTxnId !== orderId && (
                <div className="flex items-center justify-between py-2 md:text-[15px] lg:text-[15px]">
                  <span className="text-slate-500 font-medium">Merchant Ref ID</span>
                  <span className="font-mono text-slate-800">{merchantTxnId}</span>
                </div>
              )}

              {/* Aadhaar Number */}
              {!isUpiWithdrawal && (
                <div className="flex items-center justify-between py-2 md:text-[15px] lg:text-[15px]">
                  <span className="text-slate-500 font-medium">Customer Aadhaar</span>
                  <span className="font-mono text-slate-800">{aadhaarNumber}</span>
                </div>
              )}

              {/* Mobile Number */}
              {!isUpiWithdrawal && (
                <div className="flex items-center justify-between py-2 md:text-[15px] lg:text-[15px]">
                  <span className="text-slate-500 font-medium">Mobile Number</span>
                  <span className="font-medium text-slate-800">{mobileNumber}</span>
                </div>
              )}

              {/* Date & Time */}
              <div className="flex items-center justify-between py-2 md:text-[15px] lg:text-[15px]">
                <span className="text-slate-500 font-medium">Date & Time</span>
                <span className="text-slate-700 font-medium">{formattedTime}</span>
              </div>
            </div>
          </div>

          {/* Mini Statement Section (Rendered for mini_statement service) */}
          <div className="max-h-[280px] overflow-y-auto divide-y divide-slate-100 pr-1 overscroll-contain no-scrollbar print:max-h-none print:overflow-visible print:pr-0">
          {isMiniStatement && (
            <div className="rounded-2xl border border-slate-100 bg-white p-4 sm:p-5">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs md:text-[16px] lg:text-[16px] font-bold uppercase tracking-wider text-slate-700">
                  Recent Statement Entries
                </h4>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#0112FE]">
                  {miniStatement.length} entries
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {miniStatement.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-400">
                    No recent transaction records available.
                  </p>
                ) : (
                  miniStatement.map((item, idx) => {
                    const typeStr = String(item?.type || "").trim().toLowerCase();
                    const isCredit =
                      typeStr === "cr" ||
                      typeStr.startsWith("cr") ||
                      typeStr.includes("credit");

                    const amt = Number(item?.amount) || 0;

                    let formattedDate = item?.date || "-";
                    if (item?.date && String(item.date).includes("-") && String(item.date).length >= 8) {
                      const transactionDate = new Date(item.date);
                      if (!isNaN(transactionDate.getTime())) {
                        formattedDate = transactionDate.toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                          hour12: true,
                        });
                      }
                    }

                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-3 py-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {item?.narration?.trim() || "Transaction"}
                          </p>

                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {formattedDate}
                          </p>

                          <p
                            className={`mt-1 text-[10px] font-bold ${
                              isCredit ? "text-emerald-600" : "text-rose-500"
                            }`}
                          >
                            {isCredit ? "Credit" : "Debit"}
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <p
                            className={`text-sm font-bold ${
                              isCredit ? "text-emerald-600" : "text-rose-500"
                            }`}
                          >
                            {isCredit ? "+" : "-"}₹{inr(amt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {/* Action Buttons (Outside printable receipt card) */}
      <div className="mt-4 flex flex-col sm:flex-row gap-3 print:hidden">
        <button
          type="button"
          onClick={handlePrint}
          className="flex-1 flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition cursor-pointer shadow-2xs"
        >
          <svg className="size-4 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="6 9 6 2 18 2 18 9" />
            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
            <rect width="12" height="8" x="6" y="14" />
          </svg>
          <span>Print Receipt</span>
        </button>

        <button
          type="button"
          onClick={onNewTransaction}
          className="flex-1 rounded-2xl bg-[#0112FE] p-3 text-xs font-bold text-white hover:bg-blue-700 transition cursor-pointer shadow-sm text-center"
        >
          Done / New Transaction
        </button>
      </div>
    </div>
  );
}
