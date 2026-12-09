"use client";

import { useState } from "react";
import { inr } from "@/utils/format";
import { useToast } from "@/components/ui/Toast";

export function AepsAddFundModal({
  open,
  onClose,
  onSuccess,
}) {
  const [amount, setAmount] = useState("");
  const toast = useToast((t) => t.show);

  if (!open) return null;

  const quickAmounts = [500, 1000, 2000, 5000];

  const handleSubmit = (e) => {
    e.preventDefault();
    const val = Number(amount);
    if (!val || val <= 0) {
      toast("Please enter a valid amount");
      return;
    }
    toast(`Payment gateway initiated for ₹${inr(val)}`);
    if (onSuccess) onSuccess(val);
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs" onClick={onClose} aria-hidden />
      <div className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-app md:max-w-2xl lg:max-w-2xl rounded-t-3xl bg-surface border-t border-border p-5 animate-in slide-in-from-bottom-6 duration-200">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <h3 className="text-[14px] font-bold text-text-1">Add Fund to AEPS Wallet</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-2 text-text-3 hover:text-text-1 transition"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="text-[12px] font-semibold text-text-3">Enter Amount (₹)</label>
            <div className="relative mt-1">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[16px] font-bold text-text-3">₹</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full h-12 rounded-xl border border-border bg-surface pl-8 pr-4 text-[16px] font-bold outline-none focus:border-primary transition"
              />
            </div>
          </div>

          <div className="flex gap-2">
            {quickAmounts.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setAmount(String(q))}
                className="flex-1 py-1.5 rounded-lg border border-border text-[12px] font-semibold text-text-2 hover:border-primary hover:text-primary active:scale-95 transition"
              >
                +₹{q}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-surface-2 p-3 text-[12px] text-text-3">
            Funds will be instantly credited to your AEPS working balance via UPI / QR / Netbanking.
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-primary hover:opacity-90 text-white font-bold text-[14px] shadow-sm active:scale-95 transition"
            >
              Proceed to Add Fund →
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

export function AepsWithdrawFundModal({
  open,
  onClose,
  settlementBalance = 121500.0,
  onSuccess,
}) {
  const [amount, setAmount] = useState("");
  const [transferMode, setTransferMode] = useState("IMPS");
  const toast = useToast((t) => t.show);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const val = Number(amount);
    if (!val || val <= 0) {
      toast("Please enter a valid amount");
      return;
    }
    if (val > settlementBalance) {
      toast("Entered amount exceeds available settlement balance");
      return;
    }
    toast(`Payout request for ₹${inr(val)} submitted via ${transferMode}!`);
    if (onSuccess) onSuccess(val);
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs" onClick={onClose} aria-hidden />
       <div className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-app md:max-w-2xl rounded-t-3xl bg-surface border-t border-border p-5 animate-in slide-in-from-bottom-6 duration-200">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <h3 className="text-[14px] font-bold text-text-1">Withdraw Fund (Settlement Payout)</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-surface-2 text-text-3 hover:text-text-1 transition"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="rounded-xl bg-primary-soft/60 border border-primary/20 p-3 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-semibold text-primary">Available for Payout</div>
              <div className="mono text-[16px] font-extrabold text-primary">₹{inr(settlementBalance)}</div>
            </div>
            <button
              type="button"
              onClick={() => setAmount(String(settlementBalance))}
              className="text-[11.5px] font-bold text-primary bg-surface border border-primary/30 rounded-lg px-2.5 py-1 hover:bg-primary-soft transition"
            >
              Withdraw All
            </button>
          </div>

          <div>
            <label className="text-[12px] font-semibold text-text-3">Transfer To Registered Bank</label>
            <div className="mt-1 p-2.5 rounded-xl border border-border bg-surface-2 flex items-center justify-between">
              <div>
                <div className="text-[12.5px] font-bold text-text-1">HDFC Bank Ltd.</div>
                <div className="text-[11px] text-text-3 font-mono">A/C: ••••••••7841 • IFSC: HDFC0001234</div>
              </div>
              <span className="text-[10.5px] font-bold text-primary bg-primary-soft px-2 py-0.5 rounded-md">
                Verified
              </span>
            </div>
          </div>

          <div>
            <label className="text-[12px] font-semibold text-text-3">Withdraw Amount (₹)</label>
            <div className="relative mt-1">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[16px] font-bold text-text-3">₹</span>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full h-12 rounded-xl border border-border bg-surface pl-8 pr-4 text-[16px] font-bold outline-none focus:border-primary transition"
              />
            </div>
          </div>

          <div>
            <label className="text-[12px] font-semibold text-text-3">Payout Mode</label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {["IMPS", "NEFT"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTransferMode(mode)}
                  className={`py-2 rounded-xl text-[12.5px] font-bold border transition ${
                    transferMode === mode
                      ? "bg-primary text-white border-primary"
                      : "bg-surface border-border text-text-2 hover:bg-surface-2"
                  }`}
                >
                  {mode} {mode === "IMPS" ? "(Instant)" : "(2-3 Hours)"}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-primary hover:opacity-90 text-white font-bold text-[14px] shadow-sm active:scale-95 transition"
            >
              Confirm Withdrawal →
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
