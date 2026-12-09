"use client";

import React, { useState } from "react";

export function DeleteUpiModal({ isOpen, onClose, onConfirm, upiItem }) {
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen || !upiItem) return null;

  const handleDelete = async () => {
    try {
      setSubmitting(true);
      await onConfirm(upiItem);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 transition-opacity"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-3xl border border-border bg-surface p-6 shadow-2xl animate-in zoom-in-95 duration-200">

        {/* Title & Description */}
        <h3
          id="delete-modal-title"
          className="text-center font-display text-[17px] font-bold text-text-1"
        >
          Delete UPI ID
        </h3>
        <p className="mt-2 text-center text-[13.5px] leading-relaxed text-text-2">
          Are you sure you want to remove{" "}
          <span className="font-semibold text-primary">{upiItem.upiId}</span>?
          You will no longer be able to receive payments on this QR code.
        </p>

        {/* Actions */}
        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="flex-1 rounded-2xl border border-border bg-surface py-3 font-display text-[14px] font-bold text-text-1 hover:bg-surface-2 active:scale-[0.99] disabled:opacity-50 transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleDelete}
            className="flex-1 rounded-2xl bg-accent py-3 font-display text-[14px] font-bold text-white shadow-md hover:opacity-95 active:scale-[0.99] disabled:opacity-50 transition cursor-pointer flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Deleting...</span>
              </>
            ) : (
              <span>Delete</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
