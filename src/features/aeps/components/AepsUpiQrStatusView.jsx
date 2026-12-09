"use client";

import React, { useState } from "react";
import { inr } from "@/utils/format";
import AepsTransactionResult from "./AepsTransactionResult";

export default function AepsUpiQrStatusView({
  upiTxn,
  secondsLeft = 60,
  isQrExpired = false,
  onCheckStatusNow,
  onReset,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedOrderId, setCopiedOrderId] = useState(false);

  if (!upiTxn) return null;

  function handleCopyOrderId() {
    if (!upiTxn?.order_id) return;
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(String(upiTxn.order_id));
      setCopiedOrderId(true);
      setTimeout(() => setCopiedOrderId(false), 2000);
    }
  }

  // 1. Confirmed SUCCESS -> display reusable Success Receipt
  if (upiTxn.status === "SUCCESS") {
    return (
      <AepsTransactionResult
        resultData={upiTxn.lastResult}
        service="upicashwithdrawal"
        transactionContext={{
          amount: upiTxn.amount,
          orderId: upiTxn.order_id,
        }}
        onNewTransaction={onReset}
      />
    );
  }

  // 2. Confirmed FAILED -> display dedicated Failure screen
  if (upiTxn.status === "FAILED") {
    return (
      <div className="mx-auto max-w-md lg:max-w-2xl p-2 sm:p-4">
        <div className="overflow-hidden rounded-3xl border bg-white p-6 text-center shadow-lg shadow-slate-100">
          <div className="mx-auto mb-3 flex size-14 lg:size-20 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <svg className="size-7 lg:size-12 md:size-16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="10" />
              <line x1="15" y1="9" x2="9" y2="15" />
              <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
          </div>

          <h3 className="text-base lg:text-[18px] md:text-[18px] font-bold text-slate-900">Transaction Failed</h3>
          <p className="mt-1 text-xs lg:text-[15px] md:text-[15px] font-medium text-rose-600">
            {upiTxn.statusMessage || "UPI Cash Withdrawal could not be completed."}
          </p>

          <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-3.5 lg:space-y-6 text-xs lg:text-[15px] md:text-[15px] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Amount</span>
              <span className="font-bold text-slate-900">
                ₹{inr(Number(upiTxn.amount) || 0)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Order ID</span>
              <span className="font-mono text-slate-800">{upiTxn.order_id}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="mt-5 w-full rounded-2xl bg-[#0112FE] py-3 text-xs font-bold text-white shadow-md hover:bg-blue-700 transition cursor-pointer"
          >
            Close &amp; Try Again
          </button>
        </div>
      </div>
    );
  }

  // 3. 60s Elapsed & Finalized (TIMEOUT) -> Hide QR scanner, stop infinite loader, show latest response
  if (upiTxn.status === "TIMEOUT") {
    return (
      <div className="mx-auto max-w-md lg:max-w-2xl md:max-w-2xl p-2 sm:p-4">
        <div className="overflow-hidden rounded-3xl border bg-white p-6 text-center shadow-lg shadow-slate-100">
          <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <svg className="size-7 lg:size-9 md:size-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>

          <span className="inline-block rounded-full px-3 py-0.5 text-[10px] lg:text-[13px] md:text-[14px] font-extrabold uppercase tracking-wider text-rose-600">
            QR Expired
          </span>
          <h3 className="mt-2 text-base font-bold text-slate-900 lg:text-[18px] md:text-[18px]">
            Payment Window Closed
          </h3>
          <p className="mt-1 text-xs lg:text-[16px] md:text-[16px] font-medium text-amber-800">
            {upiTxn.statusMessage || "Payment could not be confirmed within 60 seconds."}
          </p>

          <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-3.5 text-xs lg:text-[16px] md:text-[16px] space-y-2 lg:space-y-6 md:space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Amount</span>
              <span className="font-bold text-slate-900">
                ₹{inr(Number(upiTxn.amount) || 0)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Order ID</span>
              <div className="flex items-center gap-1.5 font-mono text-slate-800">
                <span>{upiTxn.order_id}</span>
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  className="text-[11px] font-sans font-semibold text-[#0112FE] cursor-pointer"
                >
                  {copiedOrderId ? (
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
          </div>

          <div
            role="alert"
            className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-[11px] lg:text-[13px] md:text-[14px] font-bold text-amber-900"
          >
            ⚠️ Do NOT hand over cash unless status is confirmed SUCCESS.
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onCheckStatusNow}
              disabled={upiTxn.isManualChecking}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#0112FE] bg-white py-2.5 text-xs lg:text-[16px] md:text-[16px]  font-bold text-[#0112FE] hover:bg-blue-50 transition cursor-pointer disabled:opacity-50"
            >
              {upiTxn.isManualChecking ? (
                <>
                  <span className="size-3.5 animate-spin rounded-full border-2 border-[#0112FE] border-t-transparent" />
                  <span>Checking Latest Status...</span>
                </>
              ) : (
                <span>Check Status Again</span>
              )}
            </button>

            <button
              type="button"
              onClick={onReset}
              className="w-full rounded-2xl bg-[#0112FE] py-3 text-xs lg:text-[16px] md:text-[16px] font-bold text-white shadow-md hover:bg-blue-700 transition cursor-pointer"
            >
              Close &amp; Back to Services
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 4. Brief final verification right when 60s completes (QR closed immediately)
  if (isQrExpired || upiTxn.isFinalizing) {
    return (
      <div className="mx-auto max-w-md p-2 sm:p-4">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg shadow-slate-100">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-blue-50">
            <span className="size-6 animate-spin rounded-full border-2 border-[#0112FE] border-t-transparent" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">Verifying Final Payment Status...</h3>
          <p className="mt-1 text-xs text-slate-500">
            Order ID: <span className="font-mono font-semibold">{upiTxn.order_id}</span>
          </p>
        </div>
      </div>
    );
  }

  const formattedCountdown = `00:${String(secondsLeft).padStart(2, "0")}`;

  // 5. Active 0-60s Window -> QR Code + Live Countdown + 10s Polling
  return (
    <div className="mx-auto flex min-h-full w-full flex-col items-center justify-center p-3">

      {/* Main QR Card */}
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl shadow-slate-100 lg:max-w-lg">

        {/* Amount Summary */}
        <div className="bg-gradient-to-b from-slate-50 to-white px-5 py-5 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-primary lg:text-[15px]">
            UPI Cash Withdrawal Amount
          </p>

          <div className="mt-1 flex items-baseline justify-center gap-1 text-3xl font-extrabold text-slate-900">
            <span className="text-xl font-semibold text-slate-400">₹</span>
            <span>{inr(Number(upiTxn.amount) || 0)}</span>
          </div>
        </div>

        {/* QR & Timer */}
        <div className="flex flex-col items-center gap-4 p-3">

          {/* QR Code */}
          <div className="relative flex min-h-[300px] w-full flex-1 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-4">
            {!imgFailed ? (
              <img
                src={upiTxn.intentLink}
                alt="UPI Cash Withdrawal QR"
                onError={() => setImgFailed(true)}
                className="h-auto max-h-[min(50dvh,420px)] max-w-full rounded-xl object-contain"
              />
            ) : (
              <iframe
                src={upiTxn.intentLink}
                title="UPI Cash Withdrawal QR"
                className="h-full min-h-[280px] max-h-[min(50dvh,420px)] w-full max-w-[320px] rounded-xl border-0 bg-white"
              />
            )}
          </div>

          {/* Countdown */}
          <div className="flex flex-col items-center gap-1">
            <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">
              Time Remaining
            </span>
            <span className="font-mono text-lg font-bold text-[#0112FE]">
              {formattedCountdown}
            </span>
          </div>
        </div>
      </div>

      {/* Separate Cancel Button */}
      <button
        type="button"
        onClick={onReset}
        className="mt-4 w-full max-w-md rounded-2xl border border-slate-200 bg-white py-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 cursor-pointer lg:mt-6 lg:max-w-lg lg:text-[15px]"
      >
        Cancel &amp; Back to Services
      </button>

    </div>
  );
}
