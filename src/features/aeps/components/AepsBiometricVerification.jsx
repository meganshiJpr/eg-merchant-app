"use client";

import { useState, useEffect } from "react";
import { captureMantraPID, convertPidXmlToCaptureResponse } from "@/lib/aeps/mantraRD";

console.log(">>> [AEPS Biometric Verification Component v2.2 Initialized] <<<");

export default function AepsBiometricVerification({
  merchantName = "",
  submitting = false,
  onComplete,
  onBack,
  mode = "ekyc", // "ekyc" | "2fa"
  title = "",
  subtitle = "",
  badgeText = "",
  scanButtonText = "",
  submitButtonText = "",
  backButtonText = "",
}) {
  const [status, setStatus] = useState("idle"); 
  const [message, setMessage] = useState("");
  const [capturedPidXml, setCapturedPidXml] = useState("");

  // Automatically reset to fresh idle scanner whenever mode switches (e.g. eKYC -> 2FA)
  useEffect(() => {
    setStatus("idle");
    setMessage("");
    setCapturedPidXml("");
  }, [mode]);

  const displayTitle =
    title ||
    (mode === "2fa"
      ? "Merchant 2FA Authentication"
      : "Aadhaar Biometric Verification");

  const displayBadge =
    badgeText ||
    (mode === "2fa" ? "● Two-Factor Auth (2FA)" : "● RD Parser v2 Active");

  const displaySubtitle =
    subtitle ||
    (mode === "2fa"
      ? merchantName
        ? `Daily 2FA authentication for: ${merchantName}`
        : "Capture merchant fingerprint for daily AEPS two-factor authentication"
      : merchantName
      ? `Authenticating merchant: ${merchantName}`
      : "Capture merchant fingerprint to verify AEPS identity");

  const displayScanBtn =
    scanButtonText ||
    (mode === "2fa" ? "Start 2FA Scanning" : "Scan Fingerprint");

  const displaySubmitBtn =
    submitButtonText ||
    (mode === "2fa"
      ? "Verify 2FA & Activate Services"
      : "Submit Complete Application");

  const displayBackBtn = backButtonText ||
    (mode === "2fa" ? "Back to Biometric Verification" : "Back to OTP Verification");

  async function handleCapture() {
    setStatus("capturing");
    setMessage(
      mode === "2fa"
        ? "Place your finger firmly on the Mantra scanner for 2FA..."
        : "Place your finger firmly on the Mantra scanner..."
    );

    try {
      console.log(`Starting fingerprint capture with mode: ${mode}`);
      const result = await captureMantraPID({ mode });
      setCapturedPidXml(result.pidXml);
      setStatus("success");
      setMessage(
        mode === "2fa"
          ? "2FA Fingerprint captured successfully! Ready for verification."
          : "Fingerprint captured successfully! Ready for final submission."
      );
    } catch (error) {
      setStatus("error");
      setMessage(
        error?.message ||
          "Could not capture fingerprint. Please check the Mantra RD Service and try again."
      );
    }
  }

  function handleRetry() {
    setStatus("idle");
    setMessage("");
    setCapturedPidXml("");
  }

  async function handleSubmit() {
    if (!capturedPidXml) return;
    if (typeof onComplete === "function") {
      try {
        const captureResponse =
        convertPidXmlToCaptureResponse(capturedPidXml);

        console.log(">>> AepsBiometricVerification - Converted Object:", captureResponse);
        console.log(">>> captureResponse is object:", typeof captureResponse === "object" && !Array.isArray(captureResponse));

        await onComplete({
          captureResponse,
          pidXml: capturedPidXml,
        });
      } catch (err) {
        setStatus("error");
        setMessage(err?.message || "Biometric verification failed. Please try again.");
      }
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      {/* Back button */}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          disabled={submitting || status === "capturing"}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition cursor-pointer"
        >
          <span>←</span>
          <span>{displayBackBtn}</span>
        </button>
      )}

      <div className="rounded-2xl border border-slate-100 bg-white p-6 sm:p-8 shadow-sm">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-[#0112FE]">
            <svg
              className="size-6"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2a10 10 0 0 0-10 10c0 4.42 2.87 8.17 6.84 9.5.5.08.66-.23.66-.5v-1.69c-2.77.6-3.36-1.34-3.36-1.34-.46-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.87 1.52 2.34 1.07 2.91.83.1-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.92 0-1.11.38-2 1.03-2.71-.1-.25-.45-1.29.1-2.64 0 0 .84-.27 2.75 1.02.79-.22 1.65-.33 2.5-.33.85 0 1.71.11 2.5.33 1.91-1.29 2.75-1.02 2.75-1.02.55 1.35.2 2.39.1 2.64.65.71 1.03 1.6 1.03 2.71 0 3.82-2.34 4.66-4.57 4.91.36.31.69.92.69 1.85V21c0 .27.16.59.67.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2z" />
            </svg>
          </div>

          <h2 className="text-lg font-bold text-slate-900">
            {displayTitle}
          </h2>
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200">
            {displayBadge}
          </span>
          <p className="mt-1 text-xs text-slate-500">
            {displaySubtitle}
          </p>
        </div>

        {/* Device Status Banner */}
        <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/60 p-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="relative flex size-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
            </span>
            <p className="mt-1 text-[11px] text-slate-500">
            Ensure your USB scanner is connected and Mantra RD Service is running on port 11100.
          </p>
          </div>
          
        </div>

        {/* Interactive Fingerprint Scanner Container */}
        <div className="mt-6 flex flex-col items-center justify-center">
          <div
            className={`relative flex size-36 items-center justify-center rounded-3xl border-2 transition-all ${
              status === "success"
                ? "border-emerald-500 bg-emerald-50 text-emerald-600 shadow-lg shadow-emerald-100"
                : status === "capturing"
                ? "border-[#0112FE] bg-blue-50 text-[#0112FE] ring-4 ring-blue-100"
                : status === "error"
                ? "border-red-400 bg-red-50 text-red-500"
                : "border-slate-200 bg-slate-50 text-slate-400"
            }`}
          >
            
            {/* Animated Laser Scanner */}
            {status === "capturing" && (
              <>
                {/* Scanning glow */}
                <div className="pointer-events-none absolute inset-x-2 top-0 h-full overflow-hidden rounded-3xl">
                  <div className="fingerprint-scan absolute inset-x-0 top-0 h-8 via-[#0112FE]/15 to-transparent" />

                  {/* Laser beam */}
                  <div className="fingerprint-laser absolute inset-x-2 top-0 h-[2px] rounded-full bg-[#0112FE] shadow-[0_0_6px_2px_#0112FE,0_0_14px_4px_rgba(1,18,254,0.35)]" />
                </div>

                {/* Scanning indicator */}
                <div className="absolute -bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-blue-600 px-2.5 py-1 text-[9px] font-semibold tracking-wider text-white shadow-md">
                  <span className="size-1.5 animate-pulse rounded-full bg-white" />
                  SCANNING
                </div>
              </>
            )}

            {/* Fingerprint / Checkmark Icon */}
            {status === "success" ? (
              <svg
                className="size-16 animate-in zoom-in-75 text-emerald-600"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 6 9 17l-5-5" />
              </svg>
            ) : (
              <svg
                className={`size-16 transition-transform ${
                  status === "capturing" ? "scale-105" : ""
                }`}
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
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
            )}
          </div>

          {/* Status Message */}
          <div className="mt-4 min-h-[38px] text-center">
            {message ? (
              <p
                className={`text-xs font-semibold ${
                  status === "success"
                    ? "text-emerald-600"
                    : status === "error"
                    ? "text-red-600"
                    : status === "capturing"
                    ? "text-[#0112FE]"
                    : "text-slate-600"
                }`}
              >
                {message}
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                {mode === "2fa"
                  ? "Click below to start scanning your fingerprint for 2FA"
                  : "Click below to start scanning your fingerprint"}
              </p>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="mt-6 space-y-3">
          {status !== "success" ? (
            <button
              type="button"
              onClick={handleCapture}
              disabled={status === "capturing"}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0112FE] p-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              {status === "capturing" ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>
                    {mode === "2fa"
                      ? "Scanning 2FA Fingerprint..."
                      : "Scanning Fingerprint..."}
                  </span>
                </>
              ) : status === "error" ? (
                <span>
                  {mode === "2fa"
                    ? "Retry 2FA Fingerprint Scan"
                    : "Retry Fingerprint Scan"}
                </span>
              ) : (
                <>
                  <span>{displayScanBtn}</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 p-3 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50 cursor-pointer shadow-xs"
            >
              {submitting ? (
                <>
                  <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <span>{displaySubmitBtn}</span>
                  <span aria-hidden="true">✓</span>
                </>
              )}
            </button>
          )}

          {status === "success" && (
            <button
              type="button"
              onClick={handleRetry}
              disabled={submitting}
              className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-800 transition cursor-pointer"
            >
              Scan Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
