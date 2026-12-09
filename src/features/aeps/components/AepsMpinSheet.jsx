"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Sheet } from "@/components/ui/Sheet";
import { inr } from "@/utils/format";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"];

export default function AepsMpinSheet({
  open,
  onClose,
  onComplete,
  serviceTitle = "AEPS Service",
  amount,
  submitting = false,
  error = "",
  submitLabel = "Confirm & Proceed →",
}) {
  const [pin, setPin] = useState("");
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    setPin("");
    setVerifying(false);
  }, [open]);

  // When submitting completes or fails, reset local verifying flag
  useEffect(() => {
    if (!submitting) {
      setVerifying(false);
    }
  }, [submitting]);

  const handleComplete = useCallback(
    (pinValue) => {
      if (!pinValue || pinValue.length !== 4) return;
      if (typeof onComplete === "function" && !verifying && !submitting) {
        setVerifying(true);
        onComplete(pinValue);
      }
    },
    [onComplete, verifying, submitting]
  );

  // Support physical keyboard typing for numbers, backspace, and Enter to submit
  useEffect(() => {
    if (!open || verifying || submitting) return;

    function handleKeyDown(e) {
      if (e.key >= "0" && e.key <= "9") {
        setPin((prev) => (prev.length < 4 ? prev + e.key : prev));
      } else if (e.key === "Backspace") {
        setPin((prev) => prev.slice(0, -1));
      } else if (e.key === "Enter") {
        if (pin.length === 4) {
          handleComplete(pin);
        }
      } else if (e.key === "Escape") {
        if (typeof onClose === "function") onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, verifying, submitting, onClose, pin, handleComplete]);

  function handleKeyClick(key) {
    if (verifying || submitting) return;
    if (key === "back") {
      setPin((prev) => prev.slice(0, -1));
    } else if (key !== "" && pin.length < 4) {
      setPin((prev) => prev + key);
    }
  }

  const hasAmount = Boolean(amount && Number(amount) > 0);

  return (
    <Sheet open={open} onClose={onClose} id="aeps-mpin-sheet">
      <div className="text-center">
        {/* Service Badge & Title */}
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-bold text-[#0112FE] mb-2">
          <span>{serviceTitle}</span>
          {hasAmount && (
            <>
              <span className="text-blue-300">•</span>
              <span>₹{inr(Number(amount))}</span>
            </>
          )}
        </div>

        <h3 className="text-base sm:text-lg font-bold text-slate-900">
          Enter 4-Digit MPIN
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Please enter your transaction MPIN to authorize.
        </p>

        {/* 4 Security Dots */}
        <div className="my-5 flex items-center justify-center gap-3.5">
          {[0, 1, 2, 3].map((i) => {
            const isFilled = i < pin.length;
            return (
              <span
                key={i}
                className={`size-4 rounded-full border-2 transition-all duration-150 ${
                  isFilled
                    ? "border-[#0112FE] bg-[#0112FE] scale-110 shadow-xs"
                    : "border-slate-300 bg-white"
                }`}
              />
            );
          })}
        </div>

        {/* Error message inside MPIN sheet if present */}
        {error && (
          <div className="mx-auto mb-3 max-w-[280px] rounded-xl border border-red-200 bg-red-50 p-2 text-center text-xs font-semibold text-red-600">
            {error}
          </div>
        )}

        {/* Numeric Keypad (3x4 Grid) */}
        <div className="mx-auto grid max-w-[280px] grid-cols-3 gap-2.5">
          {KEYS.map((k, idx) =>
            k === "" ? (
              <span key={idx} />
            ) : (
              <button
                key={idx}
                type="button"
                disabled={verifying || submitting}
                onClick={() => handleKeyClick(k)}
                className="flex h-13 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50/70 text-xl font-bold text-slate-800 transition active:scale-95 active:bg-[#EEF2FF] hover:bg-slate-100 disabled:opacity-40 cursor-pointer shadow-2xs font-mono"
              >
                {k === "back" ? (
                  <svg
                    viewBox="0 0 24 24"
                    className="size-5 fill-slate-600"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M22 5H8L2 12l6 7h14a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 22 5Zm-4.3 9.3-1.4 1.4L14 13.4l-2.3 2.3-1.4-1.4L12.6 12l-2.3-2.3 1.4-1.4L14 10.6l2.3-2.3 1.4 1.4L15.4 12Z" />
                  </svg>
                ) : (
                  k
                )}
              </button>
            )
          )}
        </div>

        {/* Processing Indicator */}
        <div className="mt-4 min-h-[20px] text-center text-xs font-semibold text-slate-500">
          {verifying || submitting ? (
            <span className="flex items-center justify-center gap-1.5 text-[#0112FE]">
              <span className="size-3.5 animate-spin rounded-full border-2 border-[#0112FE] border-t-transparent" />
              <span>Authorizing transaction...</span>
            </span>
          ) : pin.length === 4 ? (
            <span className="text-emerald-600 font-bold">✓ Ready! Click below to proceed</span>
          ) : (
            <span className="text-slate-400">Enter your 4-digit MPIN</span>
          )}
        </div>

        {/* Manual Confirm Button */}
        <div className="mt-3">
          <button
            type="button"
            disabled={pin.length !== 4 || verifying || submitting}
            onClick={() => handleComplete(pin)}
            className="w-full max-w-[280px] rounded-2xl bg-[#0112FE] py-3 text-xs font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            {verifying || submitting ? "Authorizing..." : submitLabel}
          </button>
        </div>
      </div>
    </Sheet>
  );
}
