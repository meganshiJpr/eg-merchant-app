"use client";

import { useEffect, useState } from "react";
import { SubHeader } from "@/components/ui/SubHeader";
import { DetailRow } from "@/features/profile/components/DetailRow";
import { useToast } from "@/components/ui/Toast";
import { getMerchantDetails } from "@/features/profile/api";

export default function PersonalPage() {
  const [merchantDetailsData, setMerchantDetailsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const toast = useToast((t) => t.show);

  const fetchMerchantDetails = async () => {
    setLoading(true);
    try {
      const res = await getMerchantDetails();
      
      const details =
        res?.data?.merchant ||
        res?.data?.details ||
        res?.data ||
        res?.merchant_details ||
        res?.merchant ||
        res ||
        null;

      setMerchantDetailsData(details);
    } catch (err) {
      console.error("fetchMerchantDetails error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMerchantDetails();
  }, []);

  const merchant = Array.isArray(merchantDetailsData) ? merchantDetailsData[0] : merchantDetailsData;

  return (
    <>
      <SubHeader
        title="Personal Details"
        backHref="/profile"
        showImg={false}
      />
      <div className="p-4">
        <div className="rounded-2xl border border-border bg-surface px-4 py-1 lg:px-6 lg:py-4 lg:space-y-2.5 md:px-6 md:py-4 md:space-y-2.5">
          <DetailRow label="Full name" value={loading ? "Loading..." : merchant?.name} />
          <DetailRow label="Mobile number" value={loading ? "Loading..." :  merchant?.mobile} mono />
          <DetailRow label="Email" value={loading ? "Loading..." :  merchant?.email} />
          <DetailRow label="Date of birth" value={loading ? "Loading..." : merchant?.dob} />
          <DetailRow label="PAN" value={loading ? "Loading..." :  merchant?.pan_number} mono />
        </div>
      </div>
    </>
  );
}