"use client";

import React from "react";

export default function AepsOnboardingStatusModal({
  isOpen,
  onClose,
  providerName = "Fingpay",
  shopName = "",
  serviceName = "Aadhaar Pay",
  status = {
    profileComplete: false,
    otpVerified: false,
    biometricDone: false,
  },
  onContinueOnboarding,
  onProceedToService,
  loading = false,
}) {
  if (!isOpen) return null;

  const isAllComplete =
    status.profileComplete && status.otpVerified && status.biometricDone;

  // Determine the next pending step to resume
  let pendingStep = "form";
  if (!status.profileComplete) {
    pendingStep = "form";
  } else if (!status.otpVerified) {
    pendingStep = "otp";
  } else if (!status.biometricDone) {
    pendingStep = "biometric";
  } else {
    pendingStep = "ready";
  }

  const steps = [
    {
      id: "profile",
      title: "Merchant Profile & Shop Details",
      description: "PAN, Aadhaar, Bank Details & Address registration",
      isComplete: status.profileComplete,
      stepKey: "form",
    },
    {
      id: "otp",
      title: "2FA Mobile & Aadhaar OTP",
      description: "One-Time Password authentication with provider",
      isComplete: status.otpVerified,
      stepKey: "otp",
    },
    {
      id: "biometric",
      title: "Biometric eKYC Verification",
      description: "Mantra RD scanner fingerprint authentication",
      isComplete: status.biometricDone,
      stepKey: "biometric",
    },
  ];

  function handleActionClick() {
    if (isAllComplete) {
      if (typeof onProceedToService === "function") {
        onProceedToService();
      }
    } else {
      if (typeof onContinueOnboarding === "function") {
        onContinueOnboarding(pendingStep);
      }
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-md rounded-3xl border border-slate-100 bg-white p-6 sm:p-7 shadow-2xl transition-all">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="absolute right-5 top-5 flex size-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
        >
          <svg className="size-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
        </button>

        {/* Modal Header Icon */}
        <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-[#0112FE]">
          {isAllComplete ? (
            <svg className="size-6 text-emerald-600" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
          ) : (
            <svg className="size-6 text-[#0112FE]" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="18" x="3" y="3" rx="2" /><path d="m9 12 2 2 4-4" /></svg>
          )}
        </div>

        {/* Title */}
        <h2 className="text-lg font-bold text-slate-900">
          {isAllComplete ? "Onboarding Completed" : "AEPS Onboarding Status"}
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          {isAllComplete
            ? `Your shop is fully verified with ${providerName} for ${serviceName}.`
            : `Please complete the remaining verification steps for ${providerName}${
                shopName ? ` (${shopName})` : ""
              } to activate ${serviceName}.`}
        </p>

        {/* Steps List */}
        <div className="mt-6 space-y-3">
          {steps.map((step, idx) => {
            return (
              <div
                key={step.id}
                className={`flex items-start gap-3.5 rounded-2xl border p-3.5 transition ${
                  step.isComplete
                    ? "border-emerald-200 bg-emerald-50/50"
                    : pendingStep === step.stepKey
                    ? "border-blue-200 bg-blue-50/60 ring-1 ring-blue-200"
                    : "border-slate-100 bg-slate-50/70 opacity-70"
                }`}
              >
                {/* Status Indicator Icon */}
                <div className="mt-0.5 shrink-0">
                  {step.isComplete ? (
                    <div className="flex size-6 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <svg className="size-3.5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                    </div>
                  ) : pendingStep === step.stepKey ? (
                    <div className="flex size-6 items-center justify-center rounded-full bg-[#0112FE] text-white">
                      <span className="text-[11px] font-bold">{idx + 1}</span>
                    </div>
                  ) : (
                    <div className="flex size-6 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-400">
                      <span className="text-[11px] font-medium">{idx + 1}</span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-900">
                      {step.title}
                    </h3>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider rounded-md px-1.5 py-0.5 ${
                        step.isComplete
                          ? "bg-emerald-100 text-emerald-700"
                          : pendingStep === step.stepKey
                          ? "bg-amber-100 text-amber-700"
                          : "bg-slate-200/80 text-slate-500"
                      }`}
                    >
                      {step.isComplete ? "Completed" : "Pending"}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleActionClick}
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0112FE] p-3 text-sm font-semibold text-white transition hover:bg-blue-700 active:scale-98 disabled:opacity-60 cursor-pointer shadow-md shadow-blue-500/10"
          >
            {loading ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Loading Onboarding Form...</span>
              </>
            ) : isAllComplete ? (
              <>
                <span>Launch {serviceName}</span>
                <span aria-hidden="true">→</span>
              </>
            ) : (
              <>
                <span>Continue Onboarding</span>
                <span aria-hidden="true">→</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 transition py-1 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
