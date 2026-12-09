"use client";

import Link from "next/link";

export default function AepsSuccessView({
  referenceId = "",
  merchantName = "",
  onReset,
}) {
  return (
    <div className="mx-auto max-w-lg">
      <div className="rounded-2xl border border-slate-100 bg-white p-6 sm:p-8 text-center shadow-sm">
        {/* Animated Green Badge */}
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-3xl bg-emerald-50 text-emerald-600">
          <svg
            className="size-9"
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
        </div>

        <h2 className="text-xl font-bold text-slate-900">
          Application Submitted Successfully!
        </h2>
        <p className="mt-2 text-xs text-slate-500">
          Your AEPS merchant onboarding application and biometric verification
          have been successfully recorded.
        </p>

        {/* Reference Box */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left">
          {merchantName && (
            <div className="flex items-center justify-between py-1 text-xs">
              <span className="text-slate-500">Merchant Name</span>
              <span className="font-semibold text-slate-800">{merchantName}</span>
            </div>
          )}
          <div className="flex items-center justify-between py-1 text-xs">
            <span className="text-slate-500">Status</span>
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              Under Review
            </span>
          </div>
          {referenceId && (
            <div className="flex items-center justify-between py-1 text-xs">
              <span className="text-slate-500">Reference ID</span>
              <span className="font-mono font-medium text-slate-800">
                {referenceId}
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="flex-1 rounded-xl border border-slate-200 p-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              Submit Another
            </button>
          )}

          <Link
            href="/aeps"
            className="flex-1 rounded-xl bg-[#0112FE] p-2.5 text-xs font-semibold text-white hover:bg-blue-700 transition cursor-pointer text-center"
          >
            Go to AEPS Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
