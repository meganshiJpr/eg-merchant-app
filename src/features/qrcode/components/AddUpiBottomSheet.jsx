"use client";

import React, { useState, useEffect } from "react";
import { validateUpiId, isDuplicateUpiId } from "../utils/upiUri";

export function AddUpiBottomSheet({
  isOpen,
  onClose,
  onSave,
  existingList = [],
  editingItem = null,
}) {
  const [upiInput, setUpiInput] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isEditing = Boolean(editingItem);

  useEffect(() => {
    if (isOpen) {
      setUpiInput(editingItem ? editingItem.upiId : "");
      setIsPrimary(
        editingItem
          ? Boolean(editingItem.isPrimary || editingItem.isDefault)
          : existingList.length === 0
      );
      setErrorMsg("");
    }
  }, [isOpen, editingItem, existingList.length]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e?.preventDefault();
    const clean = upiInput.trim();

    if (!clean) {
      setErrorMsg("Please enter a UPI ID.");
      return;
    }

    if (!validateUpiId(clean)) {
      setErrorMsg("Please enter a valid UPI ID (e.g. 9694951603@ptyes).");
      return;
    }

    if (isDuplicateUpiId(clean, existingList, editingItem?.id)) {
      setErrorMsg("This UPI ID has already been added.");
      return;
    }

    try {
      setSubmitting(true);
      setErrorMsg("");
      const result = await onSave(clean, editingItem, isPrimary ? 1 : 0);
      if (result && result.success === false) {
        setErrorMsg(result.message || "Failed to save UPI ID.");
      } else {
        onClose();
      }
    } catch (err) {
      setErrorMsg(err?.message || "Failed to save UPI ID.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upi-sheet-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 transition-opacity"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-app rounded-t-3xl bg-surface p-5 sm:p-6 shadow-2xl animate-in slide-in-from-bottom duration-200">
        <h3
          id="upi-sheet-title"
          className="font-display text-[16px] font-bold text-text-1 mb-3"
        >
          {isEditing ? "Edit UPI ID" : "Enter UPI ID"}
        </h3>

        <form onSubmit={handleSubmit}>
          <div>
            <input
              type="text"
              value={upiInput}
              onChange={(e) => {
                setUpiInput(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              placeholder="e.g. 9694951603@ptyes"
              autoFocus
              className={`w-full rounded-2xl border ${
                errorMsg
                  ? "border-accent bg-accent-soft/20 text-accent"
                  : "border-border bg-surface-2 text-text-1"
              } px-4 py-3.5 text-[15px] font-medium placeholder:text-text-3 outline-none focus:border-primary focus:bg-surface transition`}
            />

            {errorMsg && (
              <p className="mt-1.5 text-[12px] font-semibold text-accent flex items-center gap-1.5">
                <span>{errorMsg}</span>
              </p>
            )}

            {/* Set as Primary UPI ID checkbox */}
            <label className="mt-3.5 flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isPrimary}
                onChange={(e) => setIsPrimary(e.target.checked)}
                className="h-4 w-4 rounded accent-primary text-primary cursor-pointer"
              />
              <span className="text-[13px] font-medium text-text-1">
                Set as Primary UPI ID
              </span>
            </label>
          </div>

          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-2xl border border-border bg-surface py-3.5 font-display text-[14px] font-bold text-text-1 hover:bg-surface-2 active:scale-[0.99] transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-2xl bg-primary py-3.5 font-display text-[14px] font-bold text-white shadow-md hover:opacity-95 active:scale-[0.99] disabled:opacity-50 transition cursor-pointer"
            >
              {submitting ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
