"use client";

import { useState, useEffect, useRef } from "react";
import {
  sendMerchantOnboardingOtp,
  verifyMerchantOnboardingOtp,
} from "@/features/aeps/api";

function maskPhoneNumber(phone = "") {
  const cleaned = String(phone || "").replace(/\D/g, "");
  if (!cleaned) return "+91 ••••••••••";

  if (cleaned.length === 10) {
    return `+91 ${cleaned.slice(0, 3)} •••• ${cleaned.slice(-2)}`;
  }
  if (cleaned.length > 4) {
    return `+91 ••••••${cleaned.slice(-4)}`;
  }
  return `+91 ${cleaned}`;
}

function extractTxnData(res) {
  if (!res) return { primary_key_id: "", encoded_fp_txn_id: "" };

  const candidates = [ res?.response?.data?.data, res?.response?.data, ];

  for (const c of candidates) {
    if (c && typeof c === "object") {
      const pId = c.primary_key_id ?? "";
      const txnId = c.encoded_fp_txn_id  ?? "";
      if (pId || txnId) {
        return {
          primary_key_id: String(pId || ""),
          encoded_fp_txn_id: String(txnId || ""),
        };
      }
    }
  }
  return { primary_key_id: "", encoded_fp_txn_id: "" };
}

export default function AepsOtpVerification({
  phoneNumber = "",
  shopId = "",
  providerId = "",
  onVerified,
  onBack,
  merchantLoginId = "",
  primary_key_id = "",
  encoded_fp_txn_id = "",
  primaryKeyId = "",
  encodeFPTxnId = "",
}) {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [timer, setTimer] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const initialPKey = primary_key_id || primaryKeyId || "";
  const initialFpTxn = encoded_fp_txn_id || encodeFPTxnId || "";

  const [txnData, setTxnData] = useState({
    primary_key_id: initialPKey,
    encoded_fp_txn_id: initialFpTxn,
  });

  useEffect(() => {
    const pKey = primary_key_id || primaryKeyId || "";
    const fpTxn = encoded_fp_txn_id || encodeFPTxnId || "";
    if (pKey || fpTxn) {
      setTxnData({
        primary_key_id: pKey,
        encoded_fp_txn_id: fpTxn,
      });
    }
  }, [primary_key_id, primaryKeyId, encoded_fp_txn_id, encodeFPTxnId]);

  const inputRefs = useRef([]);

  // Countdown timer for Resend OTP
  useEffect(() => {
    if (timer <= 0) {
      setCanResend(true);
      return;
    }

    setCanResend(false);
    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  // Focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  function handleOtpChange(index, value) {
    setError("");
    setInfoMessage("");

    const digit = value.replace(/\D/g, "");

    if (digit.length <= 1) {
      const nextOtp = [...otp];
      nextOtp[index] = digit;
      setOtp(nextOtp);

      if (digit && index < 5) {
        inputRefs.current[index + 1]?.focus();
      }
      return;
    }

    const pasted = digit.slice(0, 6).split("");
    const nextOtp = [...otp];
    pasted.forEach((char, i) => {
      if (i < 6) nextOtp[i] = char;
    });
    setOtp(nextOtp);

    const focusIndex = Math.min(pasted.length, 5);
    inputRefs.current[focusIndex]?.focus();
  }

  function handleKeyDown(index, event) {
    if (event.key === "Backspace") {
      if (!otp[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  async function handleResend() {
    if (!canResend || resending || loading) return;

    setResending(true);
    setError("");
    setInfoMessage("");

    try {
      const res = await sendMerchantOnboardingOtp({
        provider_id: providerId,
        shop_id: shopId,
        action: "resend",
        merchant_login_id: merchantLoginId,
        primary_key_id: txnData.primary_key_id,
        encoded_fp_txn_id: txnData.encoded_fp_txn_id,
      });

      if (res?.success === 0 || res?.success === false || res?.status === false) {
        throw new Error(res?.message || "Failed to resend OTP.");
      }

      const resendTxn = extractTxnData(res);
      if (resendTxn.primary_key_id || resendTxn.encoded_fp_txn_id) {
        setTxnData((prev) => ({
          primary_key_id: resendTxn.primary_key_id || prev.primary_key_id,
          encoded_fp_txn_id: resendTxn.encoded_fp_txn_id || prev.encoded_fp_txn_id,
        }));
      }

      setInfoMessage(res?.message || "A new verification code has been sent to your mobile.");
      setTimer(30);
      setCanResend(false);
      setOtp(["", "", "", "", "", ""]);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err?.message || "Could not resend OTP. Please try again.");
    } finally {
      setResending(false);
    }
  }

  async function handleVerify(e) {
    if (e && e.preventDefault) e.preventDefault();
    setError("");
    setInfoMessage("");

    const fullOtp = otp.join("");
    if (fullOtp.length !== 6) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }

    setLoading(true);

    try {
      const res = await verifyMerchantOnboardingOtp({
        provider_id: providerId,
        shop_id: shopId,
        otp: fullOtp,
        action: "verify",
        merchant_login_id: merchantLoginId,
        primary_key_id: txnData.primary_key_id,
        encoded_fp_txn_id: txnData.encoded_fp_txn_id,
      });

      if (res?.success === 0 || res?.success === false || res?.status === false) {
        throw new Error(res?.message || "Invalid OTP. Please check and re-enter.");
      }

      if (typeof onVerified === "function") {
        onVerified(fullOtp, txnData);
      }
    } catch (err) {
      setError(err?.message || "Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  }
  const isOtpComplete = otp.every((d) => d !== "");

  return (
    <div className="mx-auto max-w-lg">
      {/* Back button */}
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition cursor-pointer"
        >
          <span>←</span>
          <span>Back to Application Form</span>
        </button>
      )}

      <div className="rounded-2xl border border-slate-100 bg-white p-6 sm:p-8 shadow-sm">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-[#0112FE]">
        <svg className="size-7" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
        </div>

        <div className="text-center">
          <h2 className="text-lg font-bold text-slate-900">
            Verify Mobile Number
          </h2>
          <p className="mt-1.5 text-xs text-slate-500">
            Enter the 6-digit verification code sent to your registered mobile
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-800 tracking-wide">
            {maskPhoneNumber(phoneNumber)}
          </p>
        </div>

        <form onSubmit={handleVerify} className="mt-7">
          <div className="flex justify-center gap-2 sm:gap-3">
            {otp.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => (inputRefs.current[idx] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                disabled={loading}
                className="size-12 sm:size-13 rounded-xl border border-slate-200 bg-white text-center text-lg font-bold text-slate-900 outline-none transition focus:border-[#0112FE] focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
              />
            ))}
          </div>

          {infoMessage && (
            <p className="mt-4 text-center text-xs font-medium text-emerald-600">
              {infoMessage}
            </p>
          )}

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 p-2.5 text-center text-xs font-semibold text-red-600"
            >
              {error}
            </div>
          )}

          <div className="mt-5 text-center text-xs text-slate-500">
            {canResend ? (
              <button
                type="button"
                onClick={handleResend}
                disabled={resending || loading}
                className="font-semibold text-[#0112FE] hover:underline cursor-pointer disabled:opacity-50"
              >
                {resending ? "Sending OTP..." : "Resend OTP"}
              </button>
            ) : (
              <span>
                Resend OTP in{" "}
                <span className="font-semibold text-slate-700">
                  00:{timer < 10 ? `0${timer}` : timer}s
                </span>
              </span>
            )}
          </div>

          <button
            type="submit"
            disabled={!isOtpComplete || loading}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0112FE] p-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50 cursor-pointer shadow-xs"
          >
            {loading ? (
              <>
                <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span>Verifying OTP...</span>
              </>
            ) : (
              <>
                <span>Verify & Proceed to Biometric</span>
                <span aria-hidden="true">→</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
