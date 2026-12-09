"use client";

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Sheet } from "@/components/ui/Sheet";
import { Pill } from "@/components/ui/Pill";
import { useToast } from "@/components/ui/Toast";
import { fetchBankList, getUpiDetails } from "@/features/profile/api";

export function UpiTab() {
  const { t } = useTranslation(["profile", "common"]);
  const toast = useToast((t) => t.show);
  const [upis, setUpis] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const [holder, setHolder] = useState("");
  const [vpa, setVpa] = useState("");
  const [mpin, setMpin] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submittingErr, setSubmittingErr] = useState("");

  const loadUpis = async () => {
    setLoading(true);
    try {
      const res = await fetchBankList();
      const rawList = res?.vpas || res?.data?.vpas || res?.response?.vpas || [];
      const formatted = (Array.isArray(rawList) ? rawList : []).map((item) => {
        const rawStatus = String(item?.vpa_status || item?.upi_status || item?.status || "Pending");
        const lowerStatus = rawStatus.toLowerCase();
        const isApproved =
          lowerStatus === "approved" || lowerStatus === "verified" || lowerStatus === "active";
        const isRejected = lowerStatus === "rejected";

        return {
          vpa: item?.vpa || item?.upi_id || "",
          holder: item?.ac_holder || item?.account_holder || "",
          status: isApproved ? "approved" : isRejected ? "rejected" : "pending",
          tag: rawStatus || (isApproved ? "Verified" : isRejected ? "Rejected" : "Processing"),
          reason: item?.vpa_reject_reason || item?.reject_reason || "",
          primary:  item?.is_primary === "1" || item?.primary === 1,
        };
      });
      setUpis(formatted);
    } catch (err) {
      console.error("Error loading UPI list:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUpis();
  }, []);

  const valid =
    holder.trim().length > 2 &&
    /^[^\s@]+@[^\s@]+$/.test(vpa.trim()) &&
    mpin.length === 4;

  function resetForm() {
    setHolder("");
    setVpa("");
    setMpin("");
    setIsPrimary(false);
    setSubmitting(false);
    setSubmittingErr("");
  }

  async function add() {
    if (!valid || submitting) return;

    setSubmitting(true);
    setSubmittingErr("");

    try {
      const res = await getUpiDetails({
        ac_holder: holder.trim(),
        vpa: vpa.trim(),
        mpin,
        is_primary: isPrimary,
      });

      const isSuccess =
        res?.success === true ||
        res?.success === 1 ||
        res?.status === true ||
        res?.status === "true" ||
        res?.status === 1;

      const msg =
        res?.message ||
        res?.msg ||
        res?.data?.message ||
        (isSuccess
          ? t("profile:upi.successMsg", "UPI ID submitted successfully")
          : t("profile:upi.errMsg", "Failed to add UPI ID."));

      if (isSuccess) {
        toast(msg);
        await loadUpis();
        setOpen(false);
        resetForm();
      } else {
        setSubmittingErr(msg);
      }
    } catch (error) {
      const errMsg =
        error?.data?.message ||
        error?.message ||
        t("profile:upi.errMsg", "Failed to add UPI ID. Please try again.");
      setSubmittingErr(errMsg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 p-4">
      {loading ? (
        <div className="py-8 text-center text-[13px] font-medium text-text-3">
          {t("profile:upi.loading", "Loading UPI accounts...")}
        </div>
      ) : upis.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-6 text-center text-[13px] text-text-3">
          {t("profile:upi.empty", "No UPI IDs added yet.")}
        </div>
      ) : (
        upis.map((u, i) => (
          <div key={u.vpa || i} className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="mono text-[14px] font-bold text-text-1">{u.vpa}</div>
                <div className="mono mt-0.5 text-[11.5px] text-text-3">Holder: {u.holder}</div>
              </div>
              <Pill tone={u.status}>{u.tag}</Pill>
            </div>
            {u.primary  && (
              <div className="mt-2 inline-block rounded-full bg-primary-soft px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-primary">
                Primary UPI ID
              </div>
            )}
            {u.reason && (
              <div className="mt-2 text-[11px] font-semibold text-accent">{u.reason}</div>
            )}
          </div>
        ))
      )}

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-xl border-[1.5px] border-dashed border-primary bg-surface py-3 font-display text-[13px] font-semibold text-primary transition active:scale-98"
      >
        {t("profile:upi.addUpiButton")}
      </button>

      <Sheet open={open} onClose={() => { setOpen(false); resetForm(); }}>
        <div className="mb-3 font-display text-[15px] font-semibold">{t("profile:upi.sheetTitle")}</div>
        <div className="flex flex-col gap-3">
          {/* 1. Account Holder Name */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-text-2">{t("profile:upi.holderLabel")}</label>
            <input
              value={holder}
              onChange={(e) => setHolder(e.target.value)}
              placeholder="Enter Account Holder Name"
              className="w-full rounded-xl border-[1.5px] border-border bg-surface px-3.5 py-3 text-[14px] outline-none focus:border-primary"
            />
          </div>

          {/* 2. Enter VPA */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-text-2">{t("profile:upi.vpaLabel")}</label>
            <input
              value={vpa}
              onChange={(e) => setVpa(e.target.value)}
              placeholder="Enter VPA (e.g. mobile@payby)"
              className="w-full rounded-xl border-[1.5px] border-border bg-surface px-3.5 py-3 text-[14px] outline-none focus:border-primary"
            />
          </div>

          {/* 3. M PIN */}
          <div>
            <label className="mb-1.5 block text-[12px] font-semibold text-text-2">M PIN</label>
            <input
              value={mpin}
              onChange={(e) => setMpin(e.target.value.replace(/\D/g, "").slice(0, 4))}
              inputMode="numeric"
              type="password"
              maxLength={4}
              placeholder="••••"
              className="mono w-full rounded-xl border-[1.5px] border-border bg-surface px-3.5 py-3 text-[14px] outline-none focus:border-primary"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-surface py-3 text-[13px] font-medium text-text-2">
            <input
              type="checkbox"
              checked={isPrimary}
              onChange={(e) => setIsPrimary(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            Set bank as default
          </label>
          
        </div>

        {submittingErr && (
          <div className="mt-2.5 text-[11.5px] font-semibold text-rose-600">
            {submittingErr}
          </div>
        )}

        <button
          type="button"
          disabled={!valid || submitting}
          onClick={add}
          className="mt-4 w-full rounded-xl bg-primary px-4 py-3.5 font-display text-[13.5px] font-semibold text-white transition active:scale-98 disabled:opacity-40"
        >
          {submitting
            ? t("profile:banks.submitting", "Submitting...")
            : t("profile:upi.submitButton")}
        </button>
      </Sheet>
    </div>
  );
}
