import { convertPidXmlToCaptureResponse } from "@/lib/aeps/mantraRD";

export const AEPS_OTP_THRESHOLD = 4000;

export function isAepsOtpRequired(service, amount) {
  return (
    (service === "cash_withdrawal" || service === "aadhaar_pay") &&
    Number(amount) > AEPS_OTP_THRESHOLD
  );
}

export function prepareCaptureResponse(captureResponse) {
  if (!captureResponse) return "";

  let parsedCapture = captureResponse;

  if (typeof captureResponse === "string") {
    try {
      parsedCapture = JSON.parse(captureResponse);
    } catch {
      parsedCapture = convertPidXmlToCaptureResponse(captureResponse);
    }
  }

  return typeof parsedCapture === "object"
    ? JSON.stringify(parsedCapture)
    : String(parsedCapture);
}

export function parseApiResponse(data) {
  if (typeof data === "string") {
    try {
      return JSON.parse(data);
    } catch {
      return data;
    }
  }
  return data;
}
