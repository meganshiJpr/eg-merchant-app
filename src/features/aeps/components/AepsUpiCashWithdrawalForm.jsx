"use client";

import React, { useState, useEffect } from "react";
import AepsMpinSheet from "./AepsMpinSheet";

const QUICK_AMOUNTS = ["500", "1000", "2000", "5000"];

export default function AepsUpiCashWithdrawalForm({
  serviceTitle = "UPI Cash Withdrawal",
  onSubmitUpiWithdrawal,
  twoFaStatus = true,
  onInitiateMerchant2Fa,
  submitting = false,
  error = "",
  serviceForms = {},
  onUpdateServiceForm,
}) {
  const [internalAmount, setInternalAmount] = useState("");
  const [mpinSheetOpen, setMpinSheetOpen] = useState(false);

  const amount =
    typeof onUpdateServiceForm === "function"
      ? serviceForms?.upicashwithdrawal?.amount || ""
      : internalAmount;

  function handleAmountChange(val) {
    const clean = String(val || "").replace(/\D/g, "").slice(0, 7);
    if (typeof onUpdateServiceForm === "function") {
      onUpdateServiceForm("upicashwithdrawal", "amount", clean);
    } else {
      setInternalAmount(clean);
    }
  }

  useEffect(() => {
    if (error) {
      setMpinSheetOpen(false);
    }
  }, [error]);

  const isAmountValid = Number(amount) > 0;
  const canContinue = isAmountValid && !submitting;

  function handleSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!canContinue) return;

    if (!twoFaStatus) {
      if (typeof onInitiateMerchant2Fa === "function") {
        onInitiateMerchant2Fa();
      }
      return;
    }

    setMpinSheetOpen(true);
  }

  function handleMpinConfirm(enteredMpin) {
    if (typeof onSubmitUpiWithdrawal === "function") {
      onSubmitUpiWithdrawal({
        amount,
        mpin: enteredMpin,
        onSuccess: () => {
          setMpinSheetOpen(false);
          handleAmountChange("");
        },
      });
    }
  }

  return (
    <div className="mt-3 rounded-3xl border border-slate-100 bg-white p-4 sm:p-4 shadow-xs transition-all">
      <div className="flex items-center gap-2 mb-3">
        <span className="h-4.5 w-1 rounded-full bg-[#0112FE]" />
        <h3 className="text-xs sm:text-sm font-bold text-slate-900">
          {serviceTitle}
        </h3>
      </div>

      {/* Daily 2FA Notification Banner (when twoFaStatus === false) */}
      {!twoFaStatus && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-base">⚠️</span>
            <div className="min-w-0">
              <p className="font-semibold text-amber-900">Daily 2FA Pending</p>
              <p className="text-[11px] text-amber-700">
                Verify fingerprint to continue.
              </p>
            </div>
          </div>

          {typeof onInitiateMerchant2Fa === "function" && (
            <button
              type="button"
              onClick={onInitiateMerchant2Fa}
              className="shrink-0 rounded-lg bg-amber-600 px-3 py-2 text-[11px] font-semibold text-white transition hover:bg-amber-700 active:scale-95 cursor-pointer"
            >
              Verify Now →
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Withdrawal Amount Input */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-slate-700">
            Withdrawal Amount (₹) <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-base font-bold text-slate-400">
              ₹
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
              placeholder="Enter withdrawal amount"
              className="w-full rounded-2xl border border-slate-200 bg-white py-3 pl-9 pr-4 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:border-[#0112FE] focus:outline-none focus:ring-1 focus:ring-[#0112FE]"
            />
          </div>

          {/* Quick Amount Pills */}
          <div className="mt-2.5 flex flex-wrap gap-2">
            {QUICK_AMOUNTS.map((preset) => {
              const isSelected = amount === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleAmountChange(preset)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    isSelected
                      ? "border border-[#0112FE] bg-[#EEF2FF] text-[#0112FE]"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  ₹{Number(preset).toLocaleString("en-IN")}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
          <svg
            className="size-3.5 shrink-0 text-slate-500"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <span>A secure QR code will be generated after M-PIN verification.</span>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-600"
          >
            {error}
          </div>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={!canContinue}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0112FE] p-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Generating QR...</span>
              </>
            ) : !twoFaStatus ? (
              <>
                <span>Complete Daily 2FA to Continue</span>
                <span aria-hidden="true" className="text-base font-bold">→</span>
              </>
            ) : (
              <>
                <span>Verify &amp; Generate QR</span>
                <span aria-hidden="true" className="text-base font-bold">→</span>
              </>
            )}
          </button>
        </div>
      </form>

      <AepsMpinSheet
        open={mpinSheetOpen}
        onClose={() => setMpinSheetOpen(false)}
        onComplete={handleMpinConfirm}
        serviceTitle={serviceTitle}
        amount={amount}
        submitting={submitting}
        error={error}
        submitLabel="Verify & Generate QR →"
      />
    </div>
  );
}
