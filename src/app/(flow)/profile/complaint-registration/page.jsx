
"use client";

import { useState } from "react";
import { SubHeader } from "@/components/ui/SubHeader";
import {FetchComplaintRegister,FetchComplaintTrack} from "@/features/profile/api";

const complaintDispositions = [
  "Transaction Successful, Amount Debited but services not received",
  "Transaction Successful, Amount Debited but Service Disconnected or Service Stopped",
  "Transaction Successful, Amount Debited but Late Payment Surcharge Charges added in next bill",
  "Erroneously paid in wrong account",
  "Duplicate Payment",
  "Erroneously paid the wrong amount",
  "Payment information not received from Biller or Delay in receiving payment information from the Biller",
  "Bill Paid but Amount not adjusted or still showing due amount",
];

export default function ComplaintRegistration() {
  const [mode, setMode] = useState("register");
  const [transactionId, setTransactionId] = useState("");
  const [complaintDescription, setComplaintDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setTransactionId("");
    setComplaintDescription("");
    setError("");
    setResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    const transaction_id = transactionId.trim();

    if (!transaction_id) {
      setError(
        mode === "register"
          ? "Please enter B-Connect TXN ID."
          : "Please enter Complaint ID."
      );
      return;
    }

    if (mode === "register" && !complaintDescription) {
      setError("Please select a complaint description.");
      return;
    }

    setLoading(true);

    try {
      const response =
        mode === "register"
          ? await FetchComplaintRegister({
              transaction_id,
              complaint_description: complaintDescription,
            })
          : await FetchComplaintTrack({ transaction_id });

      console.log("Complaint API response:", response);

      // Adjust these checks if your API uses a different success format.
      const isSuccess =
        response?.success === true ||
        response?.status === "success" ||
        response?.status === 1;

      if (!isSuccess) {
        setError(
          response?.message ||
            response?.msg ||
            "Request failed. Please try again."
        );
        return;
      }

      setResult({
        mode,
        response,
      });
    } catch (err) {
      console.error("Complaint submission error:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const responseData = result?.response?.data ?? result?.response;

  const complaintId =
    responseData?.complaint_id ??
    responseData?.complaintId ??
    responseData?.reference_id ??
    responseData?.referenceId ??
    responseData?.ticket_id;

  return (
    <>
      <SubHeader title="Complaint Registration" backHref="/profile" />

      <div className="border border-border bg-surface p-4 shadow-sm">
        <div className="my-4 border-t border-border" />

        {/* Radio Options */}
        <div className="flex items-center gap-6">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="complaintMode"
              value="register"
              checked={mode === "register"}
              onChange={() => handleModeChange("register")}
              className="h-5 w-5 accent-primary"
            />
            <span className="text-[14px] text-text-2">Registration</span>
          </label>

          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="complaintMode"
              value="track"
              checked={mode === "track"}
              onChange={() => handleModeChange("track")}
              className="h-5 w-5 accent-primary"
            />
            <span className="text-[14px] text-text-2">Tracking</span>
          </label>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-2 block text-[14px] font-medium text-text">
              {mode === "register" ? "B-Connect TXN ID" : "Complaint ID"}
            </label>

            <input
              type="text"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              placeholder={
                mode === "register"
                  ? "Enter B-Connect TXN ID"
                  : "Enter Complaint ID"
              }
              disabled={loading}
              className="h-12 w-full rounded-full border border-border bg-page px-4 text-[14px] text-text outline-none focus:border-primary disabled:opacity-60"
            />
          </div>

          {mode === "register" && (
            <div>
              <label className="mb-2 block text-[14px] font-medium text-text">
                Complaint Description
              </label>

              <select
                value={complaintDescription}
                onChange={(e) => setComplaintDescription(e.target.value)}
                disabled={loading}
                className="w-full max-w-full rounded-full border border-border bg-page px-4 py-3 text-[14px] text-text-2 outline-none focus:border-primary disabled:opacity-60"
              >
                <option value="" disabled>
                  Select complaint description
                </option>

                {complaintDispositions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>
          )}

          {error && (
            <p role="alert" className="text-[13px] text-red-500">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-primary text-[14px] font-semibold text-white transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : mode === "register"
                ? "Submit Complaint"
                : "Track Complaint"}
          </button>
        </form>
      </div>

      {/* API Result Modal */}
      {result && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-[340px] rounded-xl bg-surface px-5 py-6 text-center shadow-xl">
            <h3 className="text-[16px] font-semibold text-text">
              {result.mode === "register"
                ? "Complaint Registered"
                : "Complaint Tracking"}
            </h3>

            <p className="mt-3 text-[14px] leading-5 text-text-2">
              {result.response?.message ||
                result.response?.msg ||
                (result.mode === "register"
                  ? "Your complaint has been registered successfully."
                  : "Complaint details fetched successfully.")}
            </p>

            {result.mode === "register" && complaintId && (
              <p className="mt-3 text-[14px] text-text">
                Complaint ID:{" "}
                <span className="font-semibold">{complaintId}</span>
              </p>
            )}

            {result.mode === "track" && (
              <div className="mt-4 rounded-lg bg-page p-3 text-left">
                {Object.entries(responseData || {})
                  .filter(([, value]) =>
                    ["string", "number", "boolean"].includes(typeof value)
                  )
                  .map(([key, value]) => (
                    <p
                      key={key}
                      className="mb-1 break-words text-[12px] text-text-2"
                    >
                      <span className="font-semibold text-text">
                        {key.replaceAll("_", " ")}:
                      </span>{" "}
                      {String(value)}
                    </p>
                  ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setResult(null)}
              className="mt-5 h-10 w-20 rounded-full bg-primary text-[12px] font-semibold text-white shadow-sm transition active:scale-95"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </>
  );
}
