"use client";

import React from "react";

export function EmptyUpiState({ onAddUpi }) {
  return (
    <div className="w-full rounded-3xl border border-border bg-surface p-7 sm:p-9 text-center shadow-xs">
      <h2 className="font-display text-[18px] sm:text-[20px] font-bold text-text-1">
        Add Your UPI ID
      </h2>

      <p className="mt-2.5 text-[13.5px] leading-relaxed text-text-2 max-w-[280px] mx-auto">
        Set up your UPI ID to generate QR codes and receive payments easily
      </p>

      <div className="mt-7">
        <button
          type="button"
          onClick={onAddUpi}
          className="w-full rounded-2xl bg-primary py-3.5 font-display text-[14px] font-bold text-white shadow-md hover:opacity-95 active:scale-[0.99] transition cursor-pointer"
        >
          Add UPI ID
        </button>
      </div>
    </div>
  );
}
