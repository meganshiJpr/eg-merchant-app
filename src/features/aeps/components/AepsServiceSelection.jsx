"use client";

import React, { useState, useRef, useEffect } from "react";
import AepsCustomerServiceForm from "./AepsCustomerServiceForm";
import AepsUpiCashWithdrawalForm from "./AepsUpiCashWithdrawalForm";

// Standard AEPS services definitions matching the mockup design
export const AEPS_SERVICES = [
    {
    id: "balance_inquiry",
    title: "Balance Inquiry",
    line1: "Balance",
    line2: "Inquiry",
    icon: (
      <svg
        className="size-7 sm:size-8"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="8" y1="12" x2="12" y2="12" />
        <line x1="8" y1="15" x2="11" y2="15" />
        <circle cx="16" cy="16" r="3" />
        <path d="M16 15v1" />
        <circle cx="16" cy="17.2" r=".3" fill="currentColor" />
      </svg>
    ),
  },
    {
    id: "mini_statement",
    title: "Mini Statement",
    line1: "Mini",
    line2: "Statement",
    icon: (
      <svg
        className="size-7 sm:size-8"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="6" width="18" height="14" rx="3" />
        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <path d="M9.5 10.5h5" />
        <path d="M9.5 12.5h3.5a1.5 1.5 0 0 0 0-3h-3.5v6.5" />
        <path d="m11.5 13 2.5 3.5" />
      </svg>
    ),
  },
  {
    id: "cash_withdrawal",
    title: "Cash Withdrawal",
    line1: "Cash",
    line2: "Withdrawal",
    icon: (
      <svg
        className="size-7 sm:size-8"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="6" width="18" height="14" rx="3" />
        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <path d="M9.5 10.5h5" />
        <path d="M9.5 12.5h3.5a1.5 1.5 0 0 0 0-3h-3.5v6.5" />
        <path d="m11.5 13 2.5 3.5" />
      </svg>
    ),
  },
    {
    id: "cash_deposit",
    title: "Cash Deposit",
    line1: "Cash",
    line2: "Deposit",
    icon: (
      <svg
        className="size-7 sm:size-8"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 3v10" />
        <polyline points="8 9 12 13 16 9" />
        <path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
        <path d="M9.5 17h5" />
      </svg>
    ),
  },
  {
    id: "upicashwithdrawal",
    title: "Upi Cash Withdrawal",
    line1: "UPI",
    line2: "Cash Withdrawal",
    icon: (
      <svg
        className="size-7 sm:size-8"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
        <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
        <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
        <path d="M2 12a10 10 0 0 1 18-6" />
        <path d="M2 16h.01" />
        <path d="M21.8 16c.2-2 .131-5.354 0-6" />
        <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
        <path d="M8.65 22c.21-.66.45-1.32.57-2" />
        <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
      </svg>
    ),
  },
];

// Helper to provide brand/type icons for providers
function getProviderIcon(providerName = "") {
  const name = providerName.toLowerCase();
  if (name.includes("fingpay") || name.includes("fing")) {
    return (
      <svg
        className="size-5 text-[#0112FE]"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" />
        <path d="M14 13.12c0 2.38 0 6.38-1 8.88" />
        <path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" />
        <path d="M2 12a10 10 0 0 1 18-6" />
        <path d="M2 16h.01" />
        <path d="M21.8 16c.2-2 .131-5.354 0-6" />
        <path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" />
        <path d="M8.65 22c.21-.66.45-1.32.57-2" />
        <path d="M9 6.8a6 6 0 0 1 9 5.2v2" />
      </svg>
    );
  }
  if (name.includes("paynearby") || name.includes("nearby")) {
    return (
      <svg
        className="size-6 text-[#0112FE]"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  if (name.includes("rapi")) {
    return (
      <svg
        className="size-6 text-[#0112FE]"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    );
  }
  // Generic bank icon
  return (
    <svg
      className="size-5 text-[#0112FE]"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m2 7 10-5 10 5" />
      <path d="M10 22V10" />
      <path d="M14 22V10" />
      <path d="M4 10v12" />
      <path d="M20 10v12" />
    </svg>
  );
}

export default function AepsServiceSelection({
  shops = [],
  selectedShopId = "",
  serviceProviders = [],
  selectedServiceProvider = "",
  onSelectServiceProvider,
  selectedService = "",
  onSelectService,
  onContinue,
  onSubmitTransaction,
  onSubmitUpiWithdrawal,
  onGenerateTransactionOtp,
  onInitiateMerchant2Fa,
  bankList = [],
  loading = false,
  error = "",
  onboardCheck = {
    loading: false,
    checked: false,
    isAlreadyOnboard: false,
    status: "",
    merchantLoginId: "",
    twoFaStatus: false,
  },
}) {

  const currentServiceObj =
    AEPS_SERVICES.find((s) => s.id === selectedService) || null;

  // Manage separate form state for each service (preserves data when switching between services)
  const [serviceForms, setServiceForms] = useState({});
  const serviceContainerRef = useRef(null);

  useEffect(() => {
  if (!selectedService || !serviceContainerRef.current) return;

  const selectedElement = serviceContainerRef.current.querySelector(
    `[data-service-id="${selectedService}"]`
  );

  if (selectedElement) {
    selectedElement.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }
}, [selectedService]);

  function handleUpdateServiceForm(serviceId, patchOrKey, value) {
    if (!serviceId) return;
    setServiceForms((prev) => {
      const current = prev[serviceId] || {};
      const updated =
        typeof patchOrKey === "object"
          ? { ...current, ...patchOrKey }
          : { ...current, [patchOrKey]: value };
      return {
        ...prev,
        [serviceId]: updated,
      };
    });
  }

  const statusStr = String(onboardCheck?.status || "").toLowerCase().trim();

  // Onboarding Status Evaluation
  const isApproved =
    Boolean(onboardCheck?.checked) &&
    Boolean(onboardCheck?.isAlreadyOnboard) &&
    (statusStr === "approved" || statusStr === "success" || statusStr === "completed");

  const isPendingOrProcessing =
    Boolean(onboardCheck?.checked) &&
    (statusStr === "pending" ||
      statusStr === "processing" ||
      statusStr === "in_progress" ||
      statusStr === "under_review" ||
      statusStr.includes("pending") ||
      statusStr.includes("process") ||
      (Boolean(onboardCheck?.isAlreadyOnboard) && !isApproved));

  // AEPS Services are locked unless the merchant is already onboarded and approved
  const isServicesLocked = !isApproved;
 
  // Dynamic Continue Button text and active/disabled state
  let continueBtnText = "Continue";
  let continueBtnDisabled = false;

  // Differentiate onboarding required state from fatal blocking error
  const isOnboardingRequired =
    onboardCheck?.action === "AEPS_ONBOARDING_REQUIRED" ||
    onboardCheck?.status === "onboarding_required" ||
    (!onboardCheck?.isAlreadyOnboard && !isApproved);

  const isFatalError = Boolean(onboardCheck?.error || error) && !isOnboardingRequired;

  if (loading || onboardCheck?.loading) {
    continueBtnText = "Checking Onboarding Status...";
    continueBtnDisabled = true;
  } else if (isFatalError) {
    continueBtnText = "Unable to Continue";
    continueBtnDisabled = true;
  } else if (!selectedServiceProvider || !selectedShopId) {
    continueBtnText = "Select Provider & Shop";
    continueBtnDisabled = true;
  } else if (isApproved) {
    continueBtnText = "Continue";
    continueBtnDisabled = !selectedService;
  } else if (isPendingOrProcessing) {
    continueBtnText = "Complete Verification (OTP)";
    continueBtnDisabled = false;
  } else {
    continueBtnText = "Start Onboarding Application";
    continueBtnDisabled = false;
  }

  return (
    <div className="rounded-3xl border border-slate-100 bg-white p-3 sm:p-3 shadow-xs">
       {/* Select Service Provider  */}
      <h2 className="text-base font-semibold text-slate-900 sm:text-[13px] mb-2">
        Select Service Provider
      </h2>

      <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
  {serviceProviders.length === 0 ? (
    <div className="col-span-full py-3 text-center text-[11px] text-slate-400">
      Loading service providers...
    </div>
  ) : (
    serviceProviders.map((provider) => {
      const isSelected =
        String(selectedServiceProvider) === String(provider.id);
      const pName = provider.api_name ?? provider.name ?? "Provider";

      return (
        <button
          key={provider.id}
          type="button"
          onClick={() => onSelectServiceProvider(String(provider.id))}
          className={`flex h-10 items-center justify-between rounded-xl px-5 py-2 transition cursor-pointer text-left ${
            isSelected
              ? "border-2 border-[#0112FE] bg-[#EEF2FF] text-[#0112FE] shadow-xs"
              : "border border-slate-200/90 bg-white hover:border-slate-300"
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="shrink-0 text-[#0112FE] [&>svg]:size-4">
              {getProviderIcon(pName)}
            </div>

            <span
              className={`truncate text-[11px] sm:text-xs ${
                isSelected
                  ? "font-bold text-[#0112FE]"
                  : "font-medium text-slate-800"
              }`}
            >
              {pName}
            </span>
          </div>
        </button>
      );
    })
  )}
</div>

     {/* Choose AEPS Service  */}
      <div className="mt-3 mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900 sm:text-[13px]">
          Choose AEPS Service
        </h2>
        {onboardCheck?.loading ? (
          <span className="flex items-center gap-1.5 text-[11px] font-medium text-blue-600">
            <span className="size-3 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
            Checking status...
          </span>
        ) : isApproved ? (
          <span className="text-[11px] font-semibold text-emerald-600">
            ✓ Services Active
          </span>
        ) : onboardCheck?.checked && !onboardCheck?.isAlreadyOnboard ? (
          <span className="text-[11px] font-medium text-amber-600">
            ⚠️ Onboarding Required
          </span>
        ) : onboardCheck?.checked &&
          (onboardCheck?.status === "pending" || onboardCheck?.status === "processing") ? (
          <span className="text-[11px] font-medium text-amber-600">
            ⚠️OTP Verification Pending
          </span>
        ) : (
          <span className="text-[11px] font-medium text-slate-400">
            Services Locked
          </span>
        )}
      </div>

      {/* AEPS service */}
      <div 
      ref={serviceContainerRef}
      className="w-full overflow-x-auto no-scrollbar pb-1">
        <div className="flex gap-5 lg:gap-6 md:gap-6">
          {AEPS_SERVICES.map((srv) => {
            const isSelected = selectedService === srv.id;

            return (
              <button
                key={srv.id}
                data-service-id={srv.id}
                type="button"
                disabled={isServicesLocked}
                onClick={() => !isServicesLocked && onSelectService(srv.id)}
                className={`relative flex w-[calc((100%-36px)/4)] min-w-[calc((100%-36px)/4)] shrink-0 min-h-[50px] flex-col items-center justify-center rounded-lg px-1 py-1 text-center ${isServicesLocked
                    ? "border border-slate-200 bg-slate-50 opacity-45 cursor-not-allowed"
                    : isSelected
                      ? "border-2 border-[#0112FE] bg-[#EEF2FF]"
                      : "border border-slate-200 bg-white hover:border-slate-300"
                  }`}
              >
                <div className="mb-1 text-[#0112FE] [&>svg]:size-5">
                  {srv.icon}
                </div>

                <span
                  className={`text-[9px] lg:text-[11px] md:text-[11px] leading-tight ${isSelected
                      ? "font-bold text-slate-900"
                      : "font-medium text-slate-700"
                    }`}
                >
                  {srv.line1}
                  <br />
                  {srv.line2}
                </span>
              </button>
            );
          })}
        </div>
      </div>


      {/* Customer Details Form & Transaction Action */}
      {isApproved && selectedService === "upicashwithdrawal" ? (
        <AepsUpiCashWithdrawalForm
          serviceTitle={currentServiceObj?.title || "UPI Cash Withdrawal"}
          onSubmitUpiWithdrawal={onSubmitUpiWithdrawal}
          twoFaStatus={onboardCheck?.twoFaStatus}
          onInitiateMerchant2Fa={onInitiateMerchant2Fa}
          submitting={loading}
          error={error}
          serviceForms={serviceForms}
          onUpdateServiceForm={handleUpdateServiceForm}
        />
      ) : isApproved && selectedService ? (
        <AepsCustomerServiceForm
          selectedService={selectedService}
          serviceTitle={currentServiceObj?.title || "AEPS Service"}
          onSubmitTransaction={onSubmitTransaction || onContinue}
          onGenerateTransactionOtp={onGenerateTransactionOtp}
          bankList={bankList}
          twoFaStatus={onboardCheck?.twoFaStatus}
          onInitiateMerchant2Fa={onInitiateMerchant2Fa}
          submitting={loading}
          error={error}
          serviceForms={serviceForms}
          onUpdateServiceForm={handleUpdateServiceForm}
        />
      ) : (
        <>
          {error && (
            <div
              role="alert"
              className={`mt-4 rounded-xl border p-3 text-xs font-semibold ${
                isOnboardingRequired
                  ? "border-amber-200 bg-amber-50 text-amber-800"
                  : "border-red-200 bg-red-50 text-red-600"
              }`}
            >
              {error}
            </div>
          )}

          <div className="mt-4">
            <button
              type="button"
              onClick={onContinue}
              disabled={continueBtnDisabled}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0112FE] p-2.5 text-center text-sm sm:text-base font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {loading || onboardCheck?.loading ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>{continueBtnText}</span>
                </>
              ) : (
                <>
                  <span>{continueBtnText}</span>
                  <span aria-hidden="true" className="text-lg">→</span>
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
