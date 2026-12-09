"use client";

import React, { useState, useRef, useEffect } from "react";
import { captureMantraPID, convertPidXmlToCaptureResponse } from "@/lib/aeps/mantraRD";
import { AEPS_OTP_THRESHOLD, isAepsOtpRequired } from "@/features/aeps/helper";
import AepsMpinSheet from "./AepsMpinSheet";

export default function AepsCustomerServiceForm({
  selectedService = "balance_inquiry",
  serviceTitle = "Balance Inquiry",
  onSubmitTransaction,
  onGenerateTransactionOtp,
  bankList = [],
  twoFaStatus = true,
  onInitiateMerchant2Fa,
  submitting = false,
  error = "",
  serviceForms = {},
  onUpdateServiceForm,
}) {
  // Read current service's form data from the serviceForms map (or fallback to internal state)
  const [internalForms, setInternalForms] = useState({});
  const formsMap = serviceForms || internalForms;

  const currentForm = formsMap[selectedService] || {};
  const aadhaarRaw = currentForm.aadhaarRaw || "";
  const mobileNumber = currentForm.mobileNumber || "";
  const selectedBank = currentForm.selectedBank || null;
  const amount = currentForm.amount || "";
  const bioStatus = currentForm.bioStatus || "idle";
  const bioMessage = currentForm.bioMessage || "";
  const customerCaptureData = currentForm.customerCaptureData || null;
  const otpStatus = currentForm.otpStatus || "idle";
  const otpMessage = currentForm.otpMessage || "";
  const aadhaarOtp = currentForm.aadhaarOtp || "";
  const otpId = currentForm.otpId || "";

  function updateField(key, value) {
    if (typeof onUpdateServiceForm === "function") {
      onUpdateServiceForm(selectedService, key, value);
    } else {
      setInternalForms((prev) => ({
        ...prev,
        [selectedService]: {
          ...(prev[selectedService] || {}),
          [key]: value,
        },
      }));
    }
  }

  function updateFields(patch) {
    if (typeof onUpdateServiceForm === "function") {
      onUpdateServiceForm(selectedService, patch);
    } else {
      setInternalForms((prev) => ({
        ...prev,
        [selectedService]: {
          ...(prev[selectedService] || {}),
          ...patch,
        },
      }));
    }
  }

  const isAmountRequired =
    selectedService === "cash_withdrawal" ||
    selectedService === "cash_deposit" ||
    selectedService === "aadhaar_pay";

  // Bank Selector Dropdown & Search state
  const [bankDropdownOpen, setBankDropdownOpen] = useState(false);
  const [bankSearch, setBankSearch] = useState("");
  const bankDropdownRef = useRef(null);

  // Close bank dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (
        bankDropdownRef.current &&
        !bankDropdownRef.current.contains(event.target)
      ) {
        setBankDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Close dropdown and clear search keyword when switching services
  useEffect(() => {
    setBankDropdownOpen(false);
    setBankSearch("");
  }, [selectedService]);

  // Reset selected bank if it doesn't exist in the current bankList (e.g. switching between AEPS and Aadhaar Pay)
  useEffect(() => {
    if (selectedBank && Array.isArray(bankList) && bankList.length > 0) {
      const exists = bankList.some(
        (b) => String(b.id) === String(selectedBank.id) || String(b.iin) === String(selectedBank.iin)
      );
      if (!exists) {
        updateField("selectedBank", null);
      }
    }
  }, [bankList, selectedService]);

  const requiresOtp = isAepsOtpRequired(selectedService, amount);

  function updateInputField(key, value) {
    const patch = { [key]: value };
    const hadOtpState =
      otpStatus !== "idle" || Boolean(aadhaarOtp) || Boolean(otpId);
    const crossedThreshold =
      key === "amount" &&
      isAepsOtpRequired(selectedService, value) !== requiresOtp;

    if (hadOtpState) {
      patch.otpStatus = "idle";
      patch.otpMessage = "";
      patch.aadhaarOtp = "";
      patch.otpId = "";
    }

    if (hadOtpState || crossedThreshold) {
      patch.bioStatus = "idle";
      patch.bioMessage = "";
      patch.customerCaptureData = null;
    }

    updateFields(patch);
  }

  function handleAadhaarChange(e) {
    const rawVal = e.target.value.replace(/\D/g, "").slice(0, 12);
    updateInputField("aadhaarRaw", rawVal);
  }

  function getFormattedAadhaar() {
    if (!aadhaarRaw) return "";
    if (aadhaarRaw.length <= 12) {
      return aadhaarRaw;
    }
    return `${"X".repeat(4)} ${"X".repeat(4)} ${aadhaarRaw.slice(8)}`;
  }

  // Validation
  const isAadhaarValid = aadhaarRaw.length === 12;
  const isMobileValid = /^[6-9]\d{9}$/.test(mobileNumber);
  const isBankSelected = Boolean(selectedBank);
  const isAmountValid = !isAmountRequired || (Number(amount) > 0);
  const isOtpSent = otpStatus === "sent" && Boolean(otpId);
  const isOtpVerified =
    !requiresOtp ||
    (isOtpSent && String(aadhaarOtp || "").trim().length >= 4);
  const isBioCaptured = bioStatus === "success" && Boolean(customerCaptureData);

  const canSendOtp =
    Boolean(twoFaStatus) &&
    requiresOtp &&
    isAadhaarValid &&
    isMobileValid &&
    isBankSelected &&
    isAmountValid &&
    otpStatus !== "sending" &&
    !submitting;

  const canContinue =
    isAadhaarValid &&
    isMobileValid &&
    isBankSelected &&
    isAmountValid &&
    isOtpVerified &&
    isBioCaptured &&
    !submitting;

  async function handleSendOtp() {
    if (!canSendOtp || typeof onGenerateTransactionOtp !== "function") return;

    updateFields({
      otpStatus: "sending",
      otpMessage: "Generating Aadhaar OTP...",
      aadhaarOtp: "",
      otpId: "",
      bioStatus: "idle",
      bioMessage: "",
      customerCaptureData: null,
    });

    const otpRes = await onGenerateTransactionOtp({
      service: selectedService,
      aadhaarNumber: aadhaarRaw,
      mobileNumber,
      bank: selectedBank,
      amount,
    });

    if (otpRes?.success) {
      updateFields({
        otpStatus: "sent",
        otpMessage: otpRes.message || "Aadhaar OTP sent successfully.",
        aadhaarOtp: otpRes.otp ? String(otpRes.otp) : "",
        otpId: otpRes.otp_id,
      });
    } else {
      updateFields({
        otpStatus: "error",
        otpMessage: otpRes?.message || "Failed to generate Aadhaar OTP.",
        aadhaarOtp: "",
        otpId: "",
      });
    }
  }

  // Handle Customer Fingerprint Capture via Mantra RD Service
  async function handleCustomerCapture() {
    if (requiresOtp && !isOtpVerified) {
      updateFields({
        bioStatus: "error",
        bioMessage: isOtpSent
          ? "Please enter the Aadhaar OTP before capturing fingerprint."
          : "Please send Aadhaar OTP first before capturing fingerprint.",
      });
      return;
    }

    updateFields({
      bioStatus: "capturing",
      bioMessage: "Scanning customer fingerprint on Mantra scanner...",
    });

    try {
      console.log(">>> [AepsCustomerServiceForm] Initiating Customer Fingerprint Scan");
      const result = await captureMantraPID({
        mode: "customer",
        otp: requiresOtp ? String(aadhaarOtp || "").trim() : "",
      });
      const converted = convertPidXmlToCaptureResponse(result.pidXml);

      updateFields({
        customerCaptureData: {
          pidXml: result.pidXml,
          captureResponse: converted,
        },
        bioStatus: "success",
        bioMessage: "Customer biometric captured successfully!",
      });
    } catch (err) {
      console.error("Customer biometric capture error:", err);
      updateFields({
        bioStatus: "error",
        bioMessage:
          err?.message || "Failed to capture customer fingerprint. Please try again.",
      });
    }
  }

  const [mpinSheetOpen, setMpinSheetOpen] = useState(false);

  // Automatically close MPIN sheet if an error occurs so it displays on the main form
  useEffect(() => {
    if (error) {
      setMpinSheetOpen(false);
    }
  }, [error]);

  function handleSubmit(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!canContinue) return;

    if (!twoFaStatus) {
      if (typeof onInitiateMerchant2Fa === "function") {
        onInitiateMerchant2Fa();
        return;
      }
    }

    // Open MPIN board to collect 4-digit PIN before proceeding to final transaction API
    setMpinSheetOpen(true);
  }

  function handleMpinConfirm(enteredMpin) {
    if (typeof onSubmitTransaction === "function") {
      onSubmitTransaction({
        service: selectedService,
        serviceTitle,
        aadhaarNumber: aadhaarRaw,
        mobileNumber,
        bank: selectedBank,
        amount: isAmountRequired ? amount : undefined,
        customerBiometric: customerCaptureData,
        mpin: enteredMpin,
        ...(requiresOtp && otpId ? { otp_id: otpId } : {}),
        onSuccess: () => {
          setMpinSheetOpen(false);
          updateFields({
            aadhaarRaw: "",
            mobileNumber: "",
            selectedBank: null,
            amount: "",
            bioStatus: "idle",
            bioMessage: "",
            customerCaptureData: null,
            otpStatus: "idle",
            otpMessage: "",
            aadhaarOtp: "",
            otpId: "",
          });
        },
      });
    }
  }

  // Filter dynamic banks by search keyword
  const filteredBanks = (bankList || []).filter((b) =>
    (b?.name || "").toLowerCase().includes(bankSearch.toLowerCase()) ||
    (b?.short || "").toLowerCase().includes(bankSearch.toLowerCase()) ||
    String(b?.iin || "").includes(bankSearch)
  );

  return (
    <div className="mt-3 rounded-3xl border border-slate-100 bg-white p-4 sm:p-3 shadow-xs transition-all">
      <div className="flex items-center gap-2 mb-2">
        <span className="h-4.5 w-1 rounded-full bg-[#0112FE]" />
        {/* <h3 className="text-sm sm:text-base font-bold text-slate-900">
          Enter Customer Details
        </h3> */}
      </div>

      {/* Daily 2FA Notification Banner (Rendered only when twoFaStatus === false) */}
      {!twoFaStatus && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs">
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-base">⚠️</span>
            <div className="min-w-0">
              <p className="font-semibold text-amber-900">
                Daily 2FA Pending
              </p>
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

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Aadhaar Number <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              value={getFormattedAadhaar()}
              onChange={handleAadhaarChange}
              placeholder="XXXX XXXX 1234"
              maxLength={14}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 pr-10 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0112FE] focus:outline-none focus:ring-1 focus:ring-[#0112FE] transition"
            />
           
          </div>
          {aadhaarRaw.length > 0 && aadhaarRaw.length < 12 && (
            <p className="mt-1 text-[11px] text-amber-600">
              Please enter full 12-digit Aadhaar number
            </p>
          )}
        </div>

        {/* Field 2: Mobile Number */}
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Mobile Number <span className="text-red-500">*</span>
          </label>
          <div className="relative flex rounded-xl border border-slate-200 bg-white focus-within:border-[#0112FE] focus-within:ring-1 focus-within:ring-[#0112FE] transition overflow-hidden">
            <span className="flex items-center bg-slate-50 px-3 text-xs sm:text-sm font-semibold text-slate-600 border-r border-slate-200">
              +91
            </span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={mobileNumber}
              onChange={(e) => updateInputField("mobileNumber", e.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder="Enter 10-digit mobile number"
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
          {mobileNumber.length > 0 && mobileNumber.length < 10 && (
            <p className="mt-1 text-[11px] text-amber-600">
              Please enter valid 10-digit mobile number
            </p>
          )}
        </div>

        {/* Field 3: Select Bank */}
        <div className="relative" ref={bankDropdownRef}>
          <label className="mb-1 block text-xs font-semibold text-slate-700">
            Select Bank <span className="text-red-500">*</span>
          </label>
          <button
            type="button"
            onClick={() => setBankDropdownOpen((prev) => !prev)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left text-xs sm:text-sm transition hover:border-slate-300 focus:border-[#0112FE] focus:ring-1 focus:ring-[#0112FE] cursor-pointer"
          >
            <div className="flex items-center gap-2 truncate">
              {/* Bank Icon */}
              <svg
                className="size-4 shrink-0 text-slate-500"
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
              <span
                className={`truncate ${selectedBank ? "font-semibold text-slate-900" : "text-slate-400"
                  }`}
              >
                {selectedBank ? selectedBank.name : "Choose Bank"}
              </span>
            </div>

            <svg
              className={`size-4 shrink-0 text-slate-400 transition-transform duration-200 ${bankDropdownOpen ? "rotate-180" : ""
                }`}
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>

          {/* Searchable Bank Dropdown Menu */}
          {bankDropdownOpen && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1.5 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl transition-all">
              {/* Search Bar */}
              <div className="mb-2 px-1">
                <input
                  type="text"
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  placeholder="Search bank name or IIN..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#0112FE] focus:bg-white focus:outline-none"
                  autoFocus
                />
              </div>

              {/* Bank List */}
              <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                {(!bankList || bankList.length === 0) ? (
                  <div className="py-4 text-center text-xs text-slate-400">
                    No banks available
                  </div>
                ) : filteredBanks.length === 0 ? (
                  <div className="py-4 text-center text-xs text-slate-400">
                    No matching banks found {bankSearch ? `for "${bankSearch}"` : ""}
                  </div>
                ) : (
                  filteredBanks.map((b) => {
                    const isSelected = selectedBank?.id === b.id;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          updateInputField("selectedBank", b);
                          setBankDropdownOpen(false);
                          setBankSearch("");
                        }}
                        className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition cursor-pointer hover:bg-blue-50 ${isSelected
                            ? "bg-blue-50/70 font-bold text-[#0112FE]"
                            : "text-slate-700"
                          }`}
                      >
                        <span className="truncate">{b.name}</span>
                        <span className="ml-2 shrink-0 text-[10px] text-slate-400">
                          {b.short}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Field: Transaction Amount (Rendered only for cash_withdrawal, cash_deposit, aadhaar_pay) */}
        {isAmountRequired && (
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Enter Amount (₹) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-sm font-bold text-slate-400">
                ₹
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={amount}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 7);
                  updateInputField("amount", val);
                }}
                placeholder="Enter amount (e.g. 500)"
                className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-8 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-[#0112FE] focus:outline-none focus:ring-1 focus:ring-[#0112FE]"
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 text-[11px] text-slate-500 pt-1">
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
          <span>Your details are encrypted and used only for verification.</span>
        </div>

        {/* Conditional Aadhaar OTP Verification Card (Amount > ₹4,000 for Cash Withdrawal / Aadhaar Pay) */}
        {requiresOtp && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 transition">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                    Aadhaar OTP Required
                  </h4>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-600 leading-tight">
                  Generate Aadhaar OTP before capturing customer fingerprint.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSendOtp}
                disabled={!canSendOtp}
                className={`flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  isOtpSent
                    ? "border border-emerald-500 bg-white text-emerald-700 hover:bg-emerald-50"
                    : "bg-[#0112FE] text-white shadow-sm hover:bg-blue-700"
                }`}
              >
                {otpStatus === "sending" ? (
                  <>
                    <span className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Sending OTP...</span>
                  </>
                ) : isOtpSent ? (
                  <>
                    <span>✓</span>
                    <span>Resend OTP</span>
                  </>
                ) : (
                  <span>Send OTP</span>
                )}
              </button>
            </div>

            {isOtpSent && (
              <div className="mt-3">
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Enter Aadhaar OTP <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={aadhaarOtp}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, "").slice(0, 8);
                    updateFields({
                      aadhaarOtp: val,
                      ...(bioStatus !== "idle" || customerCaptureData
                        ? { bioStatus: "idle", bioMessage: "", customerCaptureData: null }
                        : {}),
                    });
                  }}
                  placeholder="Enter OTP received on Aadhaar-linked mobile"
                  maxLength={8}
                  className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-mono tracking-widest text-slate-900 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#0112FE] focus:outline-none focus:ring-1 focus:ring-[#0112FE]"
                />
              </div>
            )}

            {!twoFaStatus ? (
              <p className="mt-2 text-[11px] font-medium text-amber-800">
                ⚠️ Please complete your 2FA verification first to generate OTP.
              </p>
            ) : otpMessage ? (
              <p
                className={`mt-2 text-[11px] font-medium ${
                  otpStatus === "sent"
                    ? "text-emerald-700"
                    : otpStatus === "error"
                      ? "text-red-600"
                      : "text-amber-800"
                }`}
              >
                {otpStatus === "sent" ? "✓ " : otpStatus === "error" ? "⚠ " : ""}
                {otpMessage}
              </p>
            ) : !isAadhaarValid || !isMobileValid || !isBankSelected || !isAmountValid ? (
              <p className="mt-2 text-[11px] text-amber-700">
                Enter valid Aadhaar, Mobile, Bank, and Amount to enable Send OTP.
              </p>
            ) : null}
          </div>
        )}

        {/* Field 4: Customer Biometric Authentication Card */}
        <div className="rounded-2xl border border-blue-100 bg-[#F0F4FF] p-4 text-center sm:text-left transition">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            {/* Fingerprint Avatar Badge */}
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-100/80 text-[#0112FE]">
              <svg className="size-6" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" /><path d="M14 13.12c0 2.38 0 6.38-1 8.88" /><path d="M17.29 21.02c.12-.6.43-2.3.5-3.02" /><path d="M2 12a10 10 0 0 1 18-6" /><path d="M2 16h.01" /><path d="M21.8 16c.2-2 .131-5.354 0-6" /><path d="M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2" /><path d="M8.65 22c.21-.66.45-1.32.57-2" /><path d="M9 6.8a6 6 0 0 1 9 5.2v2" /></svg>
            </div>

            {/* Separator & Instructions */}
            <div className="min-w-0 flex-1">
              <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                Biometric Authentication
              </h4>
              <p className="mt-0.5 text-[11px] text-slate-500 leading-tight">
                Place customer&apos;s finger on the scanner to verify before proceeding.
              </p>
            </div>
          </div>

          {/* Scanner Button inside Card */}
          <div className="mt-3.5 flex flex-col items-center justify-center">
            <button
              type="button"
              onClick={handleCustomerCapture}
              disabled={
                bioStatus === "capturing" ||
                submitting ||
                otpStatus === "sending" ||
                (requiresOtp && !isOtpVerified)
              }
              className={`flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold transition cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed ${bioStatus === "success"
                  ? "border border-emerald-500 bg-white text-emerald-600 hover:bg-emerald-50"
                  : "border border-[#0112FE] bg-white text-[#0112FE] hover:bg-blue-50"
                }`}
            >
              {bioStatus === "capturing" ? (
                <>
                  <span className="size-3.5 animate-spin rounded-full border-2 border-[#0112FE] border-t-transparent" />
                  <span>Scanning Customer Fingerprint...</span>
                </>
              ) : bioStatus === "success" ? (
                <>
                  <span className="font-bold text-emerald-600">✓</span>
                  <span>Fingerprint Captured (Re-scan)</span>
                </>
              ) : (
                <>
                  {/* Fingerprint / Scanner Icon */}
                 <svg className="size-4 shrink-0" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4" /><path d="M14 13.12c0 2.38 0 6.38-1 8.88" /><path d="M2 12a10 10 0 0 1 18-6" /></svg>
                  <span>Capture Fingerprint</span>
                </>
              )}
            </button>

            {/* Status indicator below button */}
            <div className="mt-2 flex items-center gap-1.5 text-[11px]">
              {bioStatus === "idle" && (
                <span className="flex items-center gap-1 text-slate-500">
                  <span>ⓘ</span>
                  <span>
                    {requiresOtp && !isOtpSent
                      ? "Send Aadhaar OTP first to capture fingerprint"
                      : requiresOtp && !isOtpVerified
                        ? "Enter Aadhaar OTP above to capture fingerprint"
                        : "Biometric not captured yet"}
                  </span>
                </span>
              )}
              {bioStatus === "capturing" && (
                <span className="text-[#0112FE] font-medium">
                  {bioMessage}
                </span>
              )}
              {bioStatus === "success" && (
                <span className="flex items-center gap-1 font-semibold text-emerald-600">
                  <span>✓</span>
                  <span>{bioMessage}</span>
                </span>
              )}
              {bioStatus === "error" && (
                <span className="flex items-center gap-1 font-medium text-red-600">
                  <span>⚠</span>
                  <span>{bioMessage}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Global Error Notice if any */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-600"
          >
            {error}
          </div>
        )}

        {/* Primary Action Button: Continue */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={!canContinue}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0112FE] p-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Processing {serviceTitle}...</span>
              </>
            ) : !twoFaStatus ? (
              <>
                <span>Complete Daily 2FA to Continue</span>
                <span aria-hidden="true" className="text-base font-bold">→</span>
              </>
            ) : (
              <>
                <span>Continue</span>
                <span aria-hidden="true" className="text-base font-bold">→</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* 4-Digit MPIN Authorization Sheet */}
      <AepsMpinSheet
        open={mpinSheetOpen}
        onClose={() => setMpinSheetOpen(false)}
        onComplete={handleMpinConfirm}
        serviceTitle={serviceTitle}
        amount={isAmountRequired ? amount : undefined}
        submitting={submitting}
        error={error}
      />
    </div>
  );
}
