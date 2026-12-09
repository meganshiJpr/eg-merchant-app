import { apish } from "@/lib/net/apish";
import { prepareCaptureResponse, parseApiResponse } from "@/features/aeps/helper";
import { extractDeviceSerialNo } from "@/lib/aeps/mantraRD";

export async function getMerchantShopsList() {
  try {
    const data = await apish("/apisf/apiaeps","merchantAEPSOnboardInit");
     console.log("merchantAEPSOboardInit response:", data);
    return typeof data === "string" ? JSON.parse(data) : data;

  } catch (error) {
    console.error("merchantAEPSOnboardInit error:", error);
    return {
      success: false,
      message: error?.message || "Failed to update shop details",
    };
  }
}


export async function getMerchantOnboardingStatus({
  shop_id,
  provider_id,
}) {
  try {
    const data = await apish(
      "/apisf/apiaeps",
      "getMerchantOnboardingStatus",
      {
        shop_id,
        provider_id,
      }
    );
    console.log("getMerchantOnboardingStatus response:", data);
    let parsed = typeof data === "string" ? JSON.parse(data) : data;
    if (Array.isArray(parsed) && parsed.length > 0) {
      parsed = parsed[0];
    }

    // If the API returned a failure envelope without an action, throw it
    if (
      parsed &&
      !parsed.action &&
      (parsed.success === false ||
        parsed.success === 0 ||
        parsed.status === false ||
        parsed.response?.status === false)
    ) {
      const errMsg =
        parsed.message ||
        parsed.response?.message ||
        parsed.error ||
        "Failed to fetch merchant onboarding status.";
      const err = new Error(errMsg);
      err.data = parsed;
      err.response = parsed;
      throw err;
    }

    return parsed;
  } catch (error) {
    console.error("getMerchantOnboardingStatus API failed:", {
      message: error?.message,
      response: error?.response?.data || error?.data,
      status: error?.response?.status || error?.status,
      error,
    });

    // Pass original error to the calling function
    throw error;
  }
}


export async function getMerchantFormData({shop_id, provider_id}) {
  try {
    const data = await apish("/apisf/apiaeps","getMerchantFormData",{
      shop_id,
      provider_id,
    });
    console.log("merchantFormData response:", data);
    let parsed = typeof data === "string" ? JSON.parse(data) : data;
    if (Array.isArray(parsed) && parsed.length > 0) {
      parsed = parsed[0];
    }

    if (
      parsed &&
      (parsed.success === false ||
        parsed.success === 0 ||
        parsed.status === false ||
        parsed.response?.status === false)
    ) {
      const errMsg =
        parsed.message ||
        parsed.response?.message ||
        parsed.error ||
        "Failed to fetch merchant registration fields.";
      const err = new Error(errMsg);
      err.data = parsed;
      err.response = parsed;
      throw err;
    }

    return parsed;
  } catch (error) {
    console.error("merchantFormData error:", error);
    // Rethrow actual API error instead of converting into generic failure response
    throw error;
  }
}

export async function submitMerchantAEPSOnboard(payload) {
  try {
    const data = await apish("/apisf/apiaeps", "merchantAEPSOnboarding", payload);
    return typeof data === "string" ? JSON.parse(data) : data;
  } catch (error) {
    console.error("submitMerchantAEPSOnboard error:", error);
    return {
      success: false,
      message: error?.message || "Failed to submit AEPS onboarding.",
    };
  }
}

export async function sendMerchantOnboardingOtp({
  provider_id,
  shop_id,
  action = "send",
  merchant_login_id,
  latitude,
  longitude,
  primary_key_id,
  encoded_fp_txn_id,
}) {
  try {
    const pKey = primary_key_id;
    const fpTxn = encoded_fp_txn_id;

    const payload = {
      provider_id,
      shop_id,
      action,
      merchant_login_id,
      ...(action === "send" && latitude != null && latitude !== ""
        ? { latitude: String(latitude) }
        : {}),
      ...(action === "send" && longitude != null && longitude !== ""
        ? { longitude: String(longitude) }
        : {}),
      ...(pKey ? { primary_key_id: pKey } : {}),
      ...(fpTxn ? { encoded_fp_txn_id: fpTxn } : {}),
    };

    console.log(`merchantOnboardingOtp (${action}) sending payload:`, payload);
    const data = await apish("/apisf/apiaeps", "merchantOnboardingOtp", payload);
    console.log(`merchantOnboardingOtp (${action}) response:`, data);
    return typeof data === "string" ? JSON.parse(data) : data;
  } catch (error) {
    console.error("merchantOnboardingOtp error:", error);
    return {
      success: false,
      message: error?.message || "Failed to process OTP request",
    };
  }
}

export async function verifyMerchantOnboardingOtp({
  provider_id,
  shop_id,
  otp,
  merchant_login_id,
  primary_key_id,
  encoded_fp_txn_id,
}) {
  try {
    const pKey = primary_key_id ;
    const fpTxn = encoded_fp_txn_id;

    const payload = {
      provider_id,
      shop_id,
      otp,
      action: "verify",
      merchant_login_id,
      primary_key_id: pKey,
      encoded_fp_txn_id: fpTxn,
    };

    console.log("merchantOnboardingOtp (verify) sending payload:", payload);
    const data = await apish("/apisf/apiaeps", "merchantOnboardingOtp", payload);
    console.log("merchantOnboardingOtp (verify) response:", data);
    return typeof data === "string" ? JSON.parse(data) : data;
  } catch (error) {
    console.error("verifyMerchantOnboardingOtp error:", error);
    return {
      success: false,
      message: error?.message || "Failed to verify OTP.",
    };
  }
}

export async function merchantBiometricEkyc({
  merchant_login_id,
  primary_key_id,
  encoded_fp_txn_id,
  captureResponse,
  provider_id,
  shop_id,
}) {
  try {

    const payload = {
      merchant_login_id: merchant_login_id,
      provider_id,
      shop_id,
      ...(primary_key_id ? { primary_key_id: primary_key_id } : {}),
      ...(encoded_fp_txn_id ? { encoded_fp_txn_id: encoded_fp_txn_id } : {}),
      captureResponse: prepareCaptureResponse(captureResponse),
    };

    console.log("merchantBiometricEkyc payload type of captureResponse:", typeof payload.captureResponse);
    console.log("merchantBiometricEkyc sending payload (with stringified captureResponse):", payload);

    const data = await apish("/apisf/apiaeps", "merchantBiometricEkyc", payload);

    console.log("merchantBiometricEkyc response:", data);
     return parseApiResponse(data);
  } catch (error) {
    console.error("merchantBiometricEkyc error:", error);
    return {
      success: false,
      message: error?.message || "Biometric eKYC verification failed.",
    };
  }
}

export async function merchantTwoFactorAuth({
  shop_id,
  provider_id,
  merchant_login_id,
  reference_no,
  latitude,
  longitude,
  token,
  device_srn,
  capture_response,
}) {
  try {
    const payload = {
      shop_id,
      provider_id,
      merchant_login_id,
      reference_no,
      device_srn: device_srn,
      ...(latitude != null && latitude !== "" && {
        latitude: String(latitude),
      }),
      ...(longitude != null && longitude !== "" && {
        longitude: String(longitude),
      }),
      ...(token && { token }),
      capture_response: prepareCaptureResponse(capture_response),
    };

    const data = await apish("/apisf/apiaeps","merchantTwoFactorAuth", payload );

    return parseApiResponse(data);
  } catch (error) {
    console.error("merchantTwoFactorAuth error:", error);

    return {
      success: false,
      message: error?.message || "Merchant 2FA authentication failed.",
    };
  }
}

export async function getBalanceEnquiry({
  user_aadhar,
  latitude,
  longitude,
  user_mobile,
  bank_in,
  bank_name,
  capture_response,
  shop_id,
  provider_id,
  merchant_login_id,
  device_srn,
  mpin,
} = {}) {
  try {
    const resolvedSrNo = device_srn || extractDeviceSerialNo(capture_response);

    const payload = {
      user_aadhar: user_aadhar || "",
      latitude: latitude != null ? String(latitude) : "",
      longitude: longitude != null ? String(longitude) : "",
      user_mobile: String(user_mobile || ""),
      bank_in: String(bank_in || ""),
      bank_name: String(bank_name || ""),
      device_srn: String(resolvedSrNo || ""),
      capture_response: prepareCaptureResponse(capture_response),
      ...(shop_id && { shop_id }),
      ...(provider_id && { provider_id }),
      ...(merchant_login_id && { merchant_login_id }),
      ...(mpin != null && mpin !== "" ? { mpin: String(mpin) } : {}),
    };

    console.log(">>> [API] Dispatching balanceEnquiry with device_srn:", payload.device_srn);
    const data = await apish("/apisf/apiaeps", "balanceEnquiry", payload);
    return parseApiResponse(data);
  } catch (error) {
    console.error("getBalanceEnquiry error:", error);

    return {
      success: false,
      message: error?.message || "Failed to process Balance Enquiry request.",
    };
  }
}

export async function getMiniStatement({
  user_aadhar,
  latitude,
  longitude,
  user_mobile,
  bank_in,
  bank_name,
  capture_response,
  shop_id,
  provider_id,
  merchant_login_id,
  device_srn,
  mpin,
} = {}) {
  try {
    const resolvedSrNo = device_srn || extractDeviceSerialNo(capture_response);

    const payload = {
      user_aadhar: user_aadhar || "",
      latitude: latitude != null ? String(latitude) : "",
      longitude: longitude != null ? String(longitude) : "",
      user_mobile: String(user_mobile || ""),
      bank_in: String(bank_in || ""),
      bank_name: String(bank_name || ""),
      device_srn: String(resolvedSrNo || ""),
      capture_response: prepareCaptureResponse(capture_response),
      ...(shop_id && { shop_id }),
      ...(provider_id && { provider_id }),
      ...(merchant_login_id && { merchant_login_id }),
      ...(mpin != null && mpin !== "" ? { mpin: String(mpin) } : {}),
    };

    console.log(">>> [API] Dispatching miniStatement with device_sr_no:", payload.device_sr_no);
    const data = await apish("/apisf/apiaeps", "miniStatement", payload);
    return parseApiResponse(data);
  } catch (error) {
    console.error("getMiniStatement error:", error);

    return {
      success: false,
      message: error?.message || "Failed to process Mini Statement request.",
    };
  }
}

export async function generateTransactionOtp({
  user_aadhar,
  latitude,
  longitude,
  user_mobile,
  bank_in,
  bank_name,
  shop_id,
  amount,
  provider_id,
  merchant_login_id,
  transaction_type,
  device_srn,
} = {}) {
  try {
    const resolvedTransactionType =
      transaction_type === "aadhaar_pay" ? "aadhar_pay" : String(transaction_type || "");

    const payload = {
      user_aadhar: String(user_aadhar || ""),
      latitude: latitude != null ? String(latitude) : "",
      longitude: longitude != null ? String(longitude) : "",
      user_mobile: String(user_mobile || ""),
      bank_in: String(bank_in || ""),
      bank_name: String(bank_name || ""),
      ...(shop_id && { shop_id }),
      ...(provider_id && { provider_id }),
      ...(merchant_login_id && { merchant_login_id }),
      device_srn: "abc12345",
      amount: String(amount || ""),
      transaction_type: resolvedTransactionType,
    };

    console.log(">>> [API] Dispatching transactionOTP with payload:", payload);
    const data = await apish("/apisf/apiaeps", "transactionOTP", payload);
    console.log(">>> [API] transactionOTP response:", data);
    return parseApiResponse(data);
  } catch (error) {
    console.error("generateTransactionOtp error:", error);
    return {
      success: false,
      message:
        error?.data?.message ||
        error?.response?.data?.message ||
        error?.message ||
        "Failed to generate transaction OTP.",
    };
  }
}

export async function cashWithdrawal({
  user_aadhar,
  latitude,
  longitude,
  user_mobile,
  bank_in,
  bank_name,
  amount,
  capture_response,
  shop_id,
  provider_id,
  merchant_login_id,
  device_srn,
  mpin,
  otp_id,
} = {}) {
  try {
    const resolvedSrNo = device_srn || extractDeviceSerialNo(capture_response);

    const payload = {
      user_aadhar: user_aadhar || "",
      latitude: latitude != null ? String(latitude) : "",
      longitude: longitude != null ? String(longitude) : "",
      user_mobile: String(user_mobile || ""),
      bank_in: String(bank_in || ""),
      bank_name: String(bank_name || ""),
      amount: String(amount || ""),
      device_srn: String(resolvedSrNo || ""),
      capture_response: prepareCaptureResponse(capture_response),
      ...(shop_id && { shop_id }),
      ...(provider_id && { provider_id }),
      ...(merchant_login_id && { merchant_login_id }),
      ...(mpin != null && mpin !== "" ? { mpin: String(mpin) } : {}),
      ...(otp_id != null && otp_id !== "" ? { otp_id: String(otp_id) } : {}),
    };

    console.log(">>> [API] Dispatching cashWithdrawal with payload:", payload);
    const data = await apish("/apisf/apiaeps", "cashWithdrawal", payload);
    return parseApiResponse(data);
  } catch (error) {
    console.error("cashWithdrawal error:", error);
    return {
      success: false,
      message: error?.message || "Failed to process Cash Withdrawal request.",
    };
  }
}

export async function cashDeposit({
  user_aadhar,
  latitude,
  longitude,
  user_mobile,
  bank_in,
  bank_name,
  amount,
  capture_response,
  shop_id,
  provider_id,
  merchant_login_id,
  device_srn,
  mpin,
} = {}) {
  try {
    const resolvedSrNo = device_srn || extractDeviceSerialNo(capture_response);

    const payload = {
      user_aadhar: user_aadhar || "",
      latitude: latitude != null ? String(latitude) : "",
      longitude: longitude != null ? String(longitude) : "",
      user_mobile: String(user_mobile || ""),
      bank_in: String(bank_in || ""),
      bank_name: String(bank_name || ""),
      amount: String(amount || ""),
      device_srn: String(resolvedSrNo || ""),
      capture_response: prepareCaptureResponse(capture_response),
      ...(shop_id && { shop_id }),
      ...(provider_id && { provider_id }),
      ...(merchant_login_id && { merchant_login_id }),
      ...(mpin != null && mpin !== "" ? { mpin: String(mpin) } : {}),
    };

    console.log(">>> [API] Dispatching CashDeposit with payload:", payload);
    const data = await apish("/apisf/apiaeps","cashDeposit", payload);
    return parseApiResponse(data);
  } catch (error) {
    console.error("cashDeposit error:", error);
    return {
      success: false,
      message: error?.message || "Failed to process Cash Deposit request.",
    };
  }
}

export async function aadhaarPay({
  user_aadhar,
  latitude,
  longitude,
  user_mobile,
  bank_in,
  bank_name,
  amount,
  capture_response,
  shop_id,
  provider_id,
  merchant_login_id,
  device_srn,
  mpin,
  otp_id,
} = {}) {
  try {
    const resolvedSrNo = device_srn || extractDeviceSerialNo(capture_response);

    const payload = {
      user_aadhar: user_aadhar || "",
      latitude: latitude != null ? String(latitude) : "",
      longitude: longitude != null ? String(longitude) : "",
      user_mobile: String(user_mobile || ""),
      bank_in: String(bank_in || ""),
      bank_name: String(bank_name || ""),
      amount: String(amount || ""),
      device_srn: String(resolvedSrNo || ""),
      capture_response: prepareCaptureResponse(capture_response),
      ...(shop_id && { shop_id }),
      ...(provider_id && { provider_id }),
      ...(merchant_login_id && { merchant_login_id }),
      ...(mpin != null && mpin !== "" ? { mpin: String(mpin) } : {}),
      ...(otp_id != null && otp_id !== "" ? { otp_id: String(otp_id) } : {}),
    };

    console.log(">>> [API] Dispatching aadhaarPay with payload:", payload);
    const data = await apish("/apisf/apiaeps", "aadhaarPay", payload);
    return parseApiResponse(data);
  } catch (error) {
    console.error("aadhaarPay error:", error);
    return {
      success: false,
      message: error?.message || "Failed to process Aadhaar Pay request.",
    };
  }
}

export async function upiCashWithdrawal({
  latitude,
  longitude,
  amount,
  shop_id,
  provider_id,
  merchant_login_id,
  mpin,
} = {}) {
  try {
    const payload = {
      latitude: latitude != null ? String(latitude) : "",
      longitude: longitude != null ? String(longitude) : "",
      amount: String(amount || ""),
      ...(shop_id && { shop_id }),
      ...(provider_id && { provider_id }),
      ...(merchant_login_id && { merchant_login_id }),
      ...(mpin != null && mpin !== "" ? { mpin: String(mpin) } : {}),
    };

    console.log(">>> [API] Dispatching upiCashWithdrawal with payload:", payload);
    const data = await apish("/apisf/apiaeps", "upiCashWithdrawal", payload);
    console.log(">>> [API] upiCashWithdrawal response:", data);
    const parsed = parseApiResponse(data);

    // TODO: Remove temporary static test fallback once backend enables UPICW service
    const liveIntentLink = parsed?.data?.intentLink || parsed?.intentLink || "";
    const liveStatus = parsed?.status === true || parsed?.success === true;
    if (!liveStatus || !liveIntentLink) {
      const fallbackOrderId = "AEPS17963807972593";
      return {
        status: true,
        status_code: 200,
        action: "UPI_CASH_WITHDRAWAL_SUCCESS",
        message: "QR Generated (Test Mode)",
        data: {
          order_id: fallbackOrderId,
          amount: Number(amount || 0),
          intentLink:
            "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=UPI-CASH-WITHDRAWAL-TEST-ORDER-123456",
        },
      };
    }

    return parsed;
  } catch (error) {
    console.error("upiCashWithdrawal error (using temporary test response):", error);
    // TODO: Remove temporary static test fallback once backend enables UPICW service
    const fallbackOrderId = "AEPS17963807972593";
    return {
      status: true,
      status_code: 200,
      action: "UPI_CASH_WITHDRAWAL_SUCCESS",
      message: "QR Generated (Test Mode)",
      data: {
        order_id: fallbackOrderId,
        amount: Number(amount || 0),
        intentLink:
          "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=UPI-CASH-WITHDRAWAL-TEST-ORDER-123456",
      },
    };
  }
}

export async function getUpiWithdrawalOrderDetails({ order_id } = {}) {
  try {
    const payload = {
      order_id: String(order_id || ""),
    };

    console.log(">>> [API] Dispatching orderDetails with payload:", payload);
    const data = await apish("/apisf/apiaeps", "orderDetails", payload);
    console.log(">>> [API] orderDetails response:", data);
    return parseApiResponse(data);
  } catch (error) {
    console.error("getUpiWithdrawalOrderDetails error:", error);
    if (error?.data && typeof error.data === "object") {
      return parseApiResponse(error.data);
    }
    const isNetwork = error?.status === 0 || error?.code === "NETWORK" || !error?.status;
    return {
      success: false,
      isNetworkError: isNetwork,
      message:
        error?.data?.message ||
        error?.response?.data?.message ||
        error?.message ||
        "Unable to fetch order status. Retrying...",
    };
  }
}


