"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { upiCashWithdrawal, getUpiWithdrawalOrderDetails } from "@/features/aeps/api";

const UPI_QR_VALIDITY_SECONDS = 60;
const POLL_INTERVAL_MS = 10000;
const STORAGE_KEY = "aeps_upi_cw_active";

function normalizePayload(raw) {
  let parsed = raw;
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return {};
    }
  }
  if (Array.isArray(parsed) && parsed.length > 0) {
    parsed = parsed[0];
  }
  return parsed && typeof parsed === "object" ? parsed : {};
}

const SUCCESS_STATUSES = new Set([
  "SUCCESS",
  "CAPTURED",
  "APPROVED",
]);
const FAILED_STATUSES = new Set([
  "FAILED",
  "CANCELLED",
  "REJECTED",
]);
const PENDING_STATUSES = new Set([
  "PENDING",
  "PROCESSING",
  "INITIATED",
]);

function classifyStatusText(value, { allowPhraseMatch = false } = {}) {
  if (typeof value !== "string") return "";
  const upper = value.trim().toUpperCase();
  if (!upper) return "";

  if (SUCCESS_STATUSES.has(upper)) return "SUCCESS";
  if (FAILED_STATUSES.has(upper)) return "FAILED";
  if (PENDING_STATUSES.has(upper)) return "PENDING";

  if (allowPhraseMatch) {
    if (/\b(FAILED|FAILURE|DECLINED|REJECTED|CANCELLED|CANCELED)\b/.test(upper)) {
      return "FAILED";
    }
    if (/\b(PENDING|PROCESSING)\b/.test(upper)) {
      return "PENDING";
    }
    if (/\b(SUCCESS|SUCCESSFUL|SUCCEEDED)\b/.test(upper)) {
      return "SUCCESS";
    }
  }

  return "";
}

function resolveOrderStatus(res) {
  if (!res || res.isNetworkError) {
    return { status: "PENDING", message: res?.message || "", normalized: res || {} };
  }

  const normalized = normalizePayload(res);
  const innerRes = normalizePayload(normalized?.response);
  const dataObj =
    normalized?.response && typeof normalized.response === "object"
      ? normalizePayload(innerRes?.data)
      : normalizePayload(normalized?.data);

  // 1. Check explicit status fields first (never infer success from success:1 / status:true alone)
  const explicitStatusCandidates = [
    dataObj?.txn_status,
    dataObj?.transaction_status,
    dataObj?.order_status,
    dataObj?.payment_status,
    typeof dataObj?.status === "string" ? dataObj.status : "",
    innerRes?.txn_status,
    innerRes?.transaction_status,
    innerRes?.order_status,
    innerRes?.payment_status,
    typeof innerRes?.status === "string" ? innerRes.status : "",
    normalized?.txn_status,
    normalized?.transaction_status,
    normalized?.order_status,
    normalized?.payment_status,
    typeof normalized?.status === "string" ? normalized.status : "",
  ];

  // 2. Fallback to message fields (e.g. { success: 1, message: "Failed", data: "{}" })
  const messageCandidates = [
    dataObj?.message,
    innerRes?.message,
    normalized?.message,
    normalized?.response_message,
  ];

  let resolvedStatus = "";
  for (const candidate of explicitStatusCandidates) {
    const matched = classifyStatusText(candidate);
    if (matched) {
      resolvedStatus = matched;
      break;
    }
  }

  if (!resolvedStatus) {
    for (const candidate of messageCandidates) {
      const matched = classifyStatusText(candidate, { allowPhraseMatch: true });
      if (matched) {
        resolvedStatus = matched;
        break;
      }
    }
  }

  const message =
    dataObj?.message ||
    innerRes?.message ||
    normalized?.message ||
    normalized?.response_message ||
    "";

  if (resolvedStatus === "SUCCESS") {
    return { status: "SUCCESS", message, normalized };
  }

  if (resolvedStatus === "FAILED") {
    return { status: "FAILED", message: message || "Transaction failed.", normalized };
  }

  return { status: "PENDING", message, normalized };
}

function readStoredTxn() {
  try {
    if (typeof window === "undefined") return null;
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.order_id && parsed?.intentLink) {
      return parsed;
    }
  } catch {
    // Ignore storage read error
  }
  return null;
}

function saveStoredTxn(txn) {
  try {
    if (typeof window !== "undefined") {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(txn));
    }
  } catch {
    // Ignore storage write error
  }
}

function clearStoredTxn() {
  try {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage clear error
  }
}

export function useUpiCashWithdrawal({
  selectedShopId,
  selectedServiceProvider,
  merchantLoginId,
  gpsCoords,
  form,
  onboardCheck,
  setViewStage,
  setError,
  setSubmitting,
}) {
  const [upiTxn, setUpiTxn] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(UPI_QR_VALIDITY_SECONDS);

  const pollTimeoutRef = useRef(null);
  const countdownIntervalRef = useRef(null);
  const isInFlightRef = useRef(false);
  const pendingFinalCheckRef = useRef(false);
  const activeOrderIdRef = useRef("");
  const startedAtRef = useRef(0);
  const unmountedRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (pollTimeoutRef.current) {
      clearTimeout(pollTimeoutRef.current);
      pollTimeoutRef.current = null;
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  }, []);

  const scheduleNextPoll = useCallback((pollFn) => {
    if (unmountedRef.current || !activeOrderIdRef.current) return;
    if (pollTimeoutRef.current) {
      clearTimeout(pollTimeoutRef.current);
    }
    pollTimeoutRef.current = setTimeout(() => {
      pollFn();
    }, POLL_INTERVAL_MS);
  }, []);

  const pollOrderStatus = useCallback(async ({ isFinalCheck = false } = {}) => {
    const orderId = activeOrderIdRef.current;
    if (!orderId || unmountedRef.current) return;

    // Prevent overlapping duplicate requests
    if (isInFlightRef.current) {
      if (isFinalCheck) {
        pendingFinalCheckRef.current = true;
      }
      return;
    }

    isInFlightRef.current = true;
    try {
      const res = await getUpiWithdrawalOrderDetails({ order_id: orderId });
      if (unmountedRef.current || activeOrderIdRef.current !== orderId) return;

      const isExpiredNow =
        isFinalCheck ||
        pendingFinalCheckRef.current ||
        (startedAtRef.current > 0 &&
          Date.now() - startedAtRef.current >= UPI_QR_VALIDITY_SECONDS * 1000);

      if (res?.isNetworkError) {
        const errMsg = res.message || "Unable to confirm payment status. Please check again.";
        if (isExpiredNow) {
          clearTimers();
          clearStoredTxn();
          activeOrderIdRef.current = "";
          pendingFinalCheckRef.current = false;
          setUpiTxn((prev) =>
            prev && prev.order_id === orderId
              ? {
                  ...prev,
                  status: "TIMEOUT",
                  isFinalizing: false,
                  isManualChecking: false,
                  statusMessage: errMsg,
                  networkWarning: "",
                }
              : prev
          );
          return;
        }

        setUpiTxn((prev) =>
          prev && prev.order_id === orderId && prev.status === "PENDING"
            ? { ...prev, networkWarning: errMsg }
            : prev
        );
        scheduleNextPoll(pollOrderStatus);
        return;
      }

      const evaluated = resolveOrderStatus(res);
      console.log(">>> [UPI CW] pollOrderStatus evaluated:", evaluated.status, evaluated.message, "raw:", res);

      if (evaluated.status === "SUCCESS") {
        clearTimers();
        clearStoredTxn();
        activeOrderIdRef.current = "";
        pendingFinalCheckRef.current = false;

        setUpiTxn((prev) => {
          if (!prev) return prev;
          const completed = {
            ...prev,
            status: "SUCCESS",
            isFinalizing: false,
            isManualChecking: false,
            statusMessage: evaluated.message || "UPI Cash Withdrawal Successful",
            lastResult: evaluated.normalized,
            networkWarning: "",
          };

          try {
            if (typeof window !== "undefined") {
              sessionStorage.setItem(
                "aeps_last_receipt",
                JSON.stringify({
                  response: evaluated.normalized,
                  service: "upicashwithdrawal",
                  transactionData: {
                    amount: prev.amount,
                    orderId: prev.order_id,
                  },
                  timestamp: new Date().toISOString(),
                })
              );
            }
          } catch {
            // Ignore receipt storage error
          }

          return completed;
        });
        return;
      }

      if (evaluated.status === "FAILED") {
        clearTimers();
        clearStoredTxn();
        activeOrderIdRef.current = "";
        pendingFinalCheckRef.current = false;

        setUpiTxn((prev) =>
          prev
            ? {
                ...prev,
                status: "FAILED",
                isFinalizing: false,
                isManualChecking: false,
                statusMessage: evaluated.message || "UPI Cash Withdrawal Failed.",
                lastResult: evaluated.normalized,
                networkWarning: "",
              }
            : prev
        );
        return;
      }

      // If 60s window finished, close QR & polling and show latest response
      if (isExpiredNow) {
        clearTimers();
        clearStoredTxn();
        activeOrderIdRef.current = "";
        pendingFinalCheckRef.current = false;

        setUpiTxn((prev) =>
          prev && prev.order_id === orderId
            ? {
                ...prev,
                status: "TIMEOUT",
                isFinalizing: false,
                isManualChecking: false,
                statusMessage:
                  evaluated.message ||
                  prev.statusMessage ||
                  "QR expired. Payment status is still pending confirmation.",
                lastResult: evaluated.normalized,
                networkWarning: "",
              }
            : prev
        );
        return;
      }

      // Still PENDING inside 60s -> update latest message and continue 10s poll
      setUpiTxn((prev) =>
        prev && prev.order_id === orderId && prev.status === "PENDING"
          ? {
              ...prev,
              networkWarning: "",
              statusMessage: evaluated.message || prev.statusMessage,
              lastResult: evaluated.normalized,
            }
          : prev
      );
      scheduleNextPoll(pollOrderStatus);
    } catch (err) {
      console.error("UPI Cash Withdrawal polling exception:", err);
      const isExpiredNow =
        isFinalCheck ||
        pendingFinalCheckRef.current ||
        (startedAtRef.current > 0 &&
          Date.now() - startedAtRef.current >= UPI_QR_VALIDITY_SECONDS * 1000);

      if (!unmountedRef.current && activeOrderIdRef.current === orderId) {
        if (isExpiredNow) {
          clearTimers();
          clearStoredTxn();
          activeOrderIdRef.current = "";
          pendingFinalCheckRef.current = false;
          setUpiTxn((prev) =>
            prev && prev.order_id === orderId
              ? {
                  ...prev,
                  status: "TIMEOUT",
                  isFinalizing: false,
                  isManualChecking: false,
                  statusMessage: err?.message || "Connection issue while verifying payment.",
                  networkWarning: "",
                }
              : prev
          );
          return;
        }

        setUpiTxn((prev) =>
          prev && prev.order_id === orderId && prev.status === "PENDING"
            ? { ...prev, networkWarning: "Connection issue — retrying in 10s..." }
            : prev
        );
        scheduleNextPoll(pollOrderStatus);
      }
    } finally {
      isInFlightRef.current = false;
    }
  }, [clearTimers, scheduleNextPoll]);

  // Start countdown & 10-second polling whenever a PENDING upiTxn is active
  const startTracking = useCallback(
    (txn) => {
      clearTimers();
      isInFlightRef.current = false;
      activeOrderIdRef.current = txn.order_id;
      startedAtRef.current = txn.startedAt;
      pendingFinalCheckRef.current = false;

      const updateCountdown = () => {
        const elapsed = Math.floor((Date.now() - txn.startedAt) / 1000);
        const remaining = Math.max(0, UPI_QR_VALIDITY_SECONDS - elapsed);
        setSecondsLeft(remaining);

        if (remaining === 0) {
          clearTimers();
          clearStoredTxn();
          setUpiTxn((prev) =>
            prev && prev.order_id === txn.order_id && prev.status === "PENDING"
              ? { ...prev, isFinalizing: true }
              : prev
          );
          pollOrderStatus({ isFinalCheck: true });
        }
      };

      updateCountdown();
      countdownIntervalRef.current = setInterval(updateCountdown, 1000);

      const elapsedMs = Date.now() - txn.startedAt;
      if (elapsedMs < UPI_QR_VALIDITY_SECONDS * 1000) {
        if (elapsedMs >= POLL_INTERVAL_MS) {
          pollOrderStatus();
        } else {
          scheduleNextPoll(pollOrderStatus);
        }
      }
    },
    [clearTimers, pollOrderStatus, scheduleNextPoll]
  );

  // Restore ONLY non-expired pending transaction on mount; discard expired sessions cleanly
  useEffect(() => {
    unmountedRef.current = false;
    const stored = readStoredTxn();
    if (stored && stored.order_id) {
      const elapsedMs = Date.now() - Number(stored.startedAt || 0);
      if (elapsedMs < UPI_QR_VALIDITY_SECONDS * 1000) {
        setUpiTxn({
          ...stored,
          status: "PENDING",
          isFinalizing: false,
          isManualChecking: false,
          networkWarning: "",
        });
        if (typeof setViewStage === "function") {
          setViewStage("upi_qr_status");
        }
        startTracking(stored);
      } else {
        clearStoredTxn();
      }
    }

    return () => {
      unmountedRef.current = true;
      clearTimers();
    };
  }, [clearTimers, setViewStage, startTracking]);

  // Re-sync countdown & poll immediately when user returns to browser tab
  useEffect(() => {
    if (!upiTxn || upiTxn.status !== "PENDING") return;

    function handleReturnToTab() {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      const elapsed = Math.floor((Date.now() - upiTxn.startedAt) / 1000);
      const remaining = Math.max(0, UPI_QR_VALIDITY_SECONDS - elapsed);
      setSecondsLeft(remaining);
      if (remaining === 0) {
        clearTimers();
        clearStoredTxn();
        setUpiTxn((prev) =>
          prev && prev.order_id === upiTxn.order_id && prev.status === "PENDING"
            ? { ...prev, isFinalizing: true }
            : prev
        );
        pollOrderStatus({ isFinalCheck: true });
      } else {
        pollOrderStatus();
      }
    }

    document.addEventListener("visibilitychange", handleReturnToTab);
    window.addEventListener("focus", handleReturnToTab);
    return () => {
      document.removeEventListener("visibilitychange", handleReturnToTab);
      window.removeEventListener("focus", handleReturnToTab);
    };
  }, [upiTxn, clearTimers, pollOrderStatus]);

  async function initiateUpiCashWithdrawal({ amount, mpin, onSuccess }) {
    if (!onboardCheck?.twoFaStatus) {
      if (typeof setError === "function") {
        setError(
          "Daily 2FA Authentication is required before initiating transactions. Please scan your fingerprint to verify."
        );
      }
      if (typeof setViewStage === "function") {
        setViewStage("2fa");
      }
      return;
    }

    if (typeof setSubmitting === "function") setSubmitting(true);
    if (typeof setError === "function") setError("");

    try {
      const currentLat = gpsCoords?.latitude || form?.shopLatitude || form?.latitude || "";
      const currentLng = gpsCoords?.longitude || form?.shopLongitude || form?.longitude || "";
      const mLoginId = merchantLoginId || form?.merchantPhoneNumber || "";

      const res = await upiCashWithdrawal({
        latitude: currentLat,
        longitude: currentLng,
        amount: String(amount || ""),
        shop_id: selectedShopId,
        provider_id: selectedServiceProvider,
        merchant_login_id: mLoginId,
        mpin: String(mpin || ""),
      });

      const normalized = normalizePayload(res);
      const innerRes =
        normalized?.response && typeof normalized.response === "object"
          ? normalized.response
          : {};
      const dataObj =
        innerRes?.data && typeof innerRes.data === "object"
          ? innerRes.data
          : normalized?.data && typeof normalized.data === "object"
            ? normalized.data
            : {};

      const isSuccess = Boolean(
        normalized?.status === true ||
        normalized?.status === 1 ||
        normalized?.success === true ||
        normalized?.success === 1 ||
        innerRes?.status === true ||
        innerRes?.status === 1
      );

      if (!isSuccess) {
        const failMsg =
          dataObj?.message ||
          innerRes?.message ||
          normalized?.message ||
          normalized?.response_message ||
          "Failed to initiate UPI Cash Withdrawal. Please try again.";
        if (typeof setError === "function") setError(failMsg);
        return;
      }

      const orderId =
        dataObj?.order_id ||
        innerRes?.order_id ||
        normalized?.order_id ||
        "";

      const intentLink = "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=UPI-CASH-WITHDRAWAL-TEST-ORDER-123456";
        // dataObj?.intentLink ||
        // dataObj?.qr_link ||
        // innerRes?.intentLink ||
        // innerRes?.qr_link ||
        // normalized?.intentLink ||
        // normalized?.qr_link ||
        // "";

      if (!orderId || !intentLink) {
        if (typeof setError === "function") {
          setError("UPI Cash Withdrawal response is missing order ID or QR link.");
        }
        return;
      }

      const newTxn = {
        order_id: String(orderId),
        intentLink: String(intentLink),
        amount: String(amount || ""),
        shop_id: selectedShopId,
        provider_id: selectedServiceProvider,
        startedAt: Date.now(),
        status: "PENDING",
        statusMessage: "",
        networkWarning: "",
        isFinalizing: false,
        isManualChecking: false,
      };

      saveStoredTxn(newTxn);
      setUpiTxn(newTxn);

      if (typeof onSuccess === "function") {
        onSuccess();
      }
      if (typeof setViewStage === "function") {
        setViewStage("upi_qr_status");
      }

      startTracking(newTxn);
    } catch (err) {
      console.error("initiateUpiCashWithdrawal error:", err);
      const errMsg =
        err?.data?.message ||
        err?.response?.data?.message ||
        err?.message ||
        "Failed to initiate UPI Cash Withdrawal. Please try again.";
      if (typeof setError === "function") setError(errMsg);
    } finally {
      if (typeof setSubmitting === "function") setSubmitting(false);
    }
  }

  function checkStatusNow() {
    if (!upiTxn?.order_id) return;
    if (upiTxn.status === "SUCCESS" || upiTxn.status === "FAILED") return;

    activeOrderIdRef.current = upiTxn.order_id;
    setUpiTxn((prev) =>
      prev ? { ...prev, isManualChecking: true, networkWarning: "" } : prev
    );
    pollOrderStatus({ isFinalCheck: upiTxn.status === "TIMEOUT" || secondsLeft === 0 });
  }

  function resetUpiWithdrawal() {
    clearTimers();
    clearStoredTxn();
    activeOrderIdRef.current = "";
    pendingFinalCheckRef.current = false;
    startedAtRef.current = 0;
    setUpiTxn(null);
    setSecondsLeft(UPI_QR_VALIDITY_SECONDS);
    if (typeof setError === "function") setError("");
    if (typeof setViewStage === "function") setViewStage("selection");
  }

  return {
    upiTxn,
    secondsLeft,
    isQrExpired: secondsLeft === 0,
    initiateUpiCashWithdrawal,
    checkStatusNow,
    resetUpiWithdrawal,
  };
}
