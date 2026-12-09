"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  getBalanceEnquiry,
  getMiniStatement,
  cashWithdrawal,
  cashDeposit,
  aadhaarPay,
  generateTransactionOtp,
} from "@/features/aeps/api";
import { extractDeviceSerialNo } from "@/lib/aeps/mantraRD";

export function useAepsCustomerTransaction({
  selectedShopId,
  selectedServiceProvider,
  merchantLoginId,
  gpsCoords,
  form,
  onboardCheck,
  setOnboardCheck,
  selectedService,
  setViewStage,
  setError,
  setSubmitting,
  onSubmitProp,
}) {
  const router = useRouter();
  const [transactionResult, setTransactionResult] = useState(null);

  // Customer AEPS Transaction Handler (Balance Inquiry, Cash Withdrawal, Mini Statement, Cash Deposit, Aadhaar Pay)
  async function handleCustomerServiceTransaction(transactionData) {
    console.log(">>> [useAepsCustomerTransaction] handleCustomerServiceTransaction:", transactionData);

    // 1. Daily 2FA Check: If not completed, route merchant to 2FA screen
    if (!onboardCheck?.twoFaStatus) {
      console.warn("Daily Merchant 2FA is required before initiating transactions.");
      if (typeof setError === "function") {
        setError("Daily 2FA Authentication is required before initiating transactions. Please scan your fingerprint to verify.");
      }
      if (typeof setViewStage === "function") {
        setViewStage("2fa");
      }
      return;
    }

    if (typeof setSubmitting === "function") setSubmitting(true);
    if (typeof setError === "function") setError("");

    const banktype = transactionData.bank?.iin || "";
    const bankName =
      transactionData.bank?.name ||
      transactionData.bank?.bankName ||
      transactionData.bank?.raw?.bankName ||
      "";

    try {
      const currentLat = gpsCoords?.latitude || form?.shopLatitude || form?.latitude || "";
      const currentLng = gpsCoords?.longitude || form?.shopLongitude || form?.longitude || "";
      const mLoginId = merchantLoginId || form?.merchantPhoneNumber || "";
      const deviceSrNo = extractDeviceSerialNo(
        transactionData.customerBiometric?.pidXml ||
        transactionData.customerBiometric?.captureResponse
      );

      const txPayload = {
        user_aadhar: transactionData.aadhaarNumber,
        latitude: currentLat,
        longitude: currentLng,
        longitutde: currentLng,
        user_mobile: transactionData.mobileNumber,
        bank_in: String(banktype),
        bank_name: String(bankName || ""),
        capture_response: transactionData.customerBiometric?.captureResponse,
        device_srn: deviceSrNo,
        ...(transactionData.amount && { amount: String(transactionData.amount) }),
        shop_id: selectedShopId,
        provider_id: selectedServiceProvider,
        merchant_login_id: mLoginId,
        ...(transactionData.mpin ? { mpin: String(transactionData.mpin) } : {}),
        ...(transactionData.otp_id ? { otp_id: String(transactionData.otp_id) } : {}),
      };
 
      console.log(">>> [AEPS TRANSACTION PAYLOAD PREPARED]:", txPayload);

      let res;
      const service = transactionData.service;

      if (typeof onSubmitProp === "function") {
        res = await onSubmitProp(txPayload);
      } else if (service === "cash_withdrawal") {
        console.log(">>> [useAepsCustomerTransaction] Invoking cashWithdrawal with payload:", txPayload);
        res = await cashWithdrawal(txPayload);
        console.log(">>> [AEPS CASH WITHDRAWAL RAW RESPONSE] <<<");
        console.log(res);
      } else if (service === "cash_deposit") {
        console.log(">>> [useAepsCustomerTransaction] Invoking cashDeposit with payload:", txPayload);
        res = await cashDeposit(txPayload);
        console.log(">>> [AEPS CASH DEPOSIT RAW RESPONSE] <<<");
        console.log(res);
      } else if (service === "aadhaar_pay") {
        console.log(">>> [useAepsCustomerTransaction] Invoking aadhaarPay with payload:", txPayload);
        res = await aadhaarPay(txPayload);
        console.log(">>> [AEPS AADHAAR PAY RAW RESPONSE] <<<");
        console.log(res);
      } else if (service === "mini_statement") {
        console.log(">>> [useAepsCustomerTransaction] Invoking getMiniStatement with payload:", txPayload);
        res = await getMiniStatement(txPayload);
        console.log(">>> [AEPS MINI STATEMENT RAW RESPONSE] <<<");
        console.log(res);
      } else {
        console.log(">>> [useAepsCustomerTransaction] Invoking getBalanceEnquiry with payload:", txPayload);
        res = await getBalanceEnquiry(txPayload);
        console.log(">>> [AEPS BALANCE ENQUIRY RAW RESPONSE] <<<");
        console.log(res);
      }

      // Normalize if response is wrapped in an array [ { ... } ] or JSON string
      let normalizedRes = res;
      if (typeof normalizedRes === "string") {
        try {
          normalizedRes = JSON.parse(normalizedRes);
        } catch (e) {}
      }
      if (Array.isArray(normalizedRes) && normalizedRes.length > 0) {
        normalizedRes = normalizedRes[0];
      }
      res = normalizedRes || {};

      // Inner response object (e.g. { success: 1, response: { status: true, order_id, data } })
      const innerRes =
        res?.response && typeof res.response === "object" ? res.response : {};

      // Check if aggregator demands 2FA with FP069 response code
      if (
        res?.responsecode === "FP069" ||
        res?.data?.responsecode === "FP069" ||
        innerRes?.responsecode === "FP069" ||
        innerRes?.data?.responsecode === "FP069" ||
        res?.message?.toLowerCase().includes("2fa") ||
        innerRes?.message?.toLowerCase().includes("2fa")
      ) {
        if (typeof setOnboardCheck === "function") {
          setOnboardCheck((prev) => ({ ...prev, twoFaStatus: false }));
        }
        if (typeof setError === "function") {
          setError("Daily 2FA Authentication required before transaction. Please scan your fingerprint.");
        }
        if (typeof setViewStage === "function") {
          setViewStage("2fa");
        }
        return;
      }

      // Check transaction success strictly across outer and nested response
      const isSuccess = Boolean(
        res?.status === true ||
        res?.status === 1 ||
        res?.success === true ||
        res?.success === 1
      );

      // If transaction failed, show warning/error message on the main form without forwarding
      if (!isSuccess) {
        const failMsg =
          innerRes?.message ||
          res?.message ||
          innerRes?.data?.message ||
          res?.data?.message ||
          res?.response_message ||
          "Customer transaction failed. Please check details and try again.";
        console.warn("AEPS Transaction failed:", failMsg, res);
        if (typeof setError === "function") {
          setError(failMsg);
        }
        return;
      }

      // Clear any prior errors on success
      if (typeof setError === "function") {
        setError("");
      }

      // ONLY on success: Save live response into receipt payload and navigate to receipt route
      const liveReceiptPayload = {
        response: res,
        service: transactionData.service,
        transactionData: {
          ...transactionData,
          bankName,
          bankIin: banktype,
        },
        timestamp: new Date().toISOString(),
      };
      try {
        if (typeof window !== "undefined") {
          sessionStorage.setItem("aeps_last_receipt", JSON.stringify(liveReceiptPayload));
          sessionStorage.setItem(
            "aeps_saved_shop_provider",
            JSON.stringify({
              shopId: String(selectedShopId || ""),
              providerId: String(selectedServiceProvider || ""),
            })
          );
        }
      } catch (e) {}

      setTransactionResult(liveReceiptPayload);
      if (typeof transactionData?.onSuccess === "function") {
        transactionData.onSuccess();
      }
      if (typeof setViewStage === "function") {
        setViewStage("transaction_result");
      }
      router.push("/aeps/receipt");
    } catch (err) {
      console.error("handleCustomerServiceTransaction error:", err);
      // On network/API exception: show error on the form screen and do NOT navigate to receipt
      const errorMsg =
        err?.response?.data?.message ||
        err?.message ||
        "Customer transaction failed. Please try again.";
      if (typeof setError === "function") {
        setError(errorMsg);
      }
    } finally {
      if (typeof setSubmitting === "function") {
        setSubmitting(false);
      }
    }
  }

  async function handleGenerateTransactionOtp(otpData) {
    if (typeof setError === "function") setError("");

    const banktype = otpData.bank?.iin || "";
    const bankName =
      otpData.bank?.name ||
      otpData.bank?.bankName ||
      otpData.bank?.raw?.bankName ||
      "";
    const currentLat = gpsCoords?.latitude || form?.shopLatitude || form?.latitude || "";
    const currentLng = gpsCoords?.longitude || form?.shopLongitude || form?.longitude || "";
    const mLoginId = merchantLoginId || form?.merchantPhoneNumber || "";
    const transactionType =
      otpData.service === "aadhaar_pay" ? "aadhar_pay" : "cash_withdrawal";

    try {
      const res = await generateTransactionOtp({
        user_aadhar: otpData.aadhaarNumber,
        latitude: currentLat,
        longitude: currentLng,
        user_mobile: otpData.mobileNumber,
        bank_in: String(banktype),
        bank_name: String(bankName || ""),
        shop_id: selectedShopId,
        provider_id: selectedServiceProvider,
        merchant_login_id: mLoginId,
        transaction_type: transactionType,
        amount: String(otpData.amount || ""),
      });

      let normalizedRes = res;
      if (typeof normalizedRes === "string") {
        try {
          normalizedRes = JSON.parse(normalizedRes);
        } catch (e) {}
      }
      if (Array.isArray(normalizedRes) && normalizedRes.length > 0) {
        normalizedRes = normalizedRes[0];
      }
      normalizedRes = normalizedRes || {};

      const innerRes =
        normalizedRes?.response && typeof normalizedRes.response === "object"
          ? normalizedRes.response
          : {};
      const dataObj =
        innerRes?.data && typeof innerRes.data === "object"
          ? innerRes.data
          : normalizedRes?.data && typeof normalizedRes.data === "object"
            ? normalizedRes.data
            : {};

      const isSuccess = Boolean(
        normalizedRes?.status === true ||
        normalizedRes?.status === 1 ||
        normalizedRes?.success === true ||
        normalizedRes?.success === 1 ||
        innerRes?.status === true ||
        innerRes?.status === 1
      );

      if (!isSuccess) {
        const failMsg =
          innerRes?.message ||
          normalizedRes?.message ||
          dataObj?.message ||
          "Failed to generate Aadhaar OTP. Please try again.";
        return { success: false, message: failMsg };
      }

      const otpValue =
        dataObj?.otp ??
        innerRes?.otp ??
        normalizedRes?.otp ??
        "";

      const otpId =
        dataObj?.otp_id ??
        dataObj?.otpId ??
        dataObj?.fpTransactionId ??
        dataObj?.fpTranscationId ??
        dataObj?.txnOtpRequestId ??
        innerRes?.otp_id ??
        innerRes?.otpId ??
        innerRes?.fpTransactionId ??
        innerRes?.fpTranscationId ??
        normalizedRes?.otp_id ??
        normalizedRes?.otpId ??
        normalizedRes?.fpTransactionId ??
        normalizedRes?.fpTranscationId ??
        "";

      if (!otpId) {
        console.warn("transactionOTP response missing otp_id:", normalizedRes);
        return {
          success: false,
          message: "OTP response is missing required OTP ID details.",
        };
      }

      return {
        success: true,
        otp_id: String(otpId),
        ...(otpValue ? { otp: String(otpValue) } : {}),
        message:
          dataObj?.message ||
          innerRes?.message ||
          normalizedRes?.message ||
          "Aadhaar OTP sent successfully.",
      };
    } catch (err) {
      console.error("handleGenerateTransactionOtp error:", err);
      return {
        success: false,
        message:
          err?.data?.message ||
          err?.response?.data?.message ||
          err?.message ||
          "Failed to generate Aadhaar OTP. Please try again.",
      };
    }
  }

  return {
    transactionResult,
    setTransactionResult,
    handleCustomerServiceTransaction,
    handleGenerateTransactionOtp,
  };
}
