"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SubHeader } from "@/components/ui/SubHeader";
import AepsTransactionResult from "@/features/aeps/components/AepsTransactionResult";

export default function AepsReceiptPage() {
  const router = useRouter();
  const [receiptData, setReceiptData] = useState(null);
  const [selectedService, setSelectedService] = useState("");
  const [context, setContext] = useState({});
  const [isLoading, setIsLoading] = useState(true);

  // Load last transaction receipt data from sessionStorage if available
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const stored = sessionStorage.getItem("aeps_last_receipt");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed?.response) setReceiptData(parsed.response);
          if (parsed?.service) setSelectedService(parsed.service);
          if (parsed?.transactionData) setContext(parsed.transactionData);
        }
      }
    } catch (err) {
      console.warn("Failed to load stored receipt:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  return (
    <div className="min-h-screen bg-bg">
      <SubHeader
        title="Transaction Receipt"
        backHref="/aeps"
        showImg={false}
      />

      <div className="mx-auto max-w-4xl px-3 py-4 sm:py-6">
        {isLoading ? (
          <div className="flex justify-center py-20 text-xs font-semibold text-slate-500">
            Loading receipt...
          </div>
        ) : !receiptData ? (
          <div className="mx-auto max-w-md rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-lg shadow-slate-100">
            <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <svg className="size-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-slate-800">No Receipt Found</h3>
            <p className="mt-1 text-xs text-slate-500">
              There is no active transaction receipt in this session. Please perform a transaction first.
            </p>
            <button
              type="button"
              onClick={() => router.push("/aeps")}
              className="mt-5 w-full rounded-2xl bg-[#0112FE] py-3 text-xs font-bold text-white shadow-md hover:bg-blue-700 transition cursor-pointer"
            >
              Back to AEPS
            </button>
          </div>
        ) : (
          <AepsTransactionResult
            resultData={receiptData}
            service={selectedService}
            transactionContext={context}
            onNewTransaction={() => router.push("/aeps")}
          />
        )}
      </div>
    </div>
  );
}
