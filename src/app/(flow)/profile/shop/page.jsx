"use client";

import { useCallback, useEffect, useState } from "react";
import { SubHeader } from "@/components/ui/SubHeader";
import { DetailRow } from "@/features/profile/components/DetailRow";
import { getMerchantShops } from "@/features/profile/api";

function getKycStyle(status) {
  const value = String(status || "").toLowerCase();

  if (["verified", "approved", "success", "completed"].includes(value)) {
    return "bg-emerald-50 text-emerald-700";
  }

  if (["pending", "in progress", "under review"].includes(value)) {
    return "bg-amber-50 text-amber-700";
  }

  if (["rejected", "failed"].includes(value)) {
    return "bg-red-50 text-red-700";
  }

  return "bg-gray-100 text-gray-600";
}

function ShopSkeleton() {
  return (
    <div className="space-y-4 p-4">
      {[1, 2].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-border bg-surface p-4"
        >
          <div className="mb-4 flex gap-3">
            <div className="h-12 w-12 rounded-xl bg-border" />
            <div className="flex-1 space-y-2 py-1">
              <div className="h-4 w-2/3 rounded bg-border" />
              <div className="h-3 w-1/2 rounded bg-border" />
            </div>
          </div>
          <div className="space-y-3">
            <div className="h-3 rounded bg-border" />
            <div className="h-3 w-4/5 rounded bg-border" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ShopPage() {
  const [shopDetails, setShopDetails] = useState([]);
  const [loadingShops, setLoadingShops] = useState(true);
  const [error, setError] = useState("");
  const [expandedShop, setExpandedShop] = useState(null);

  const fetchMerchantShops = useCallback(async () => {
    setLoadingShops(true);
    setError("");

    try {
      const res = await getMerchantShops();

      const rawShops =
        res?.shops ??
        res?.data?.shops ??
        res?.data ??
        res?.merchant_shops ??
        res?.shop_list ??
        [];

      const shops = Array.isArray(rawShops) ? rawShops : [];

      setShopDetails(shops);
    } catch (err) {
      console.error("Error fetching merchant shops:", err);
      setError("Unable to load shop details. Please try again.");
    } finally {
      setLoadingShops(false);
    }
  }, []);

  useEffect(() => {
    fetchMerchantShops();
  }, [fetchMerchantShops]);

  return (
    <>
      <SubHeader
        title="Shop Details"
        backHref="/profile"
        showImg={false}
      />

      {loadingShops ? (
        <ShopSkeleton />
      ) : error ? (
        <div className="p-4">
          <div className="rounded-2xl border border-border bg-surface p-6 text-center">
            <p className="text-sm text-text-2">{error}</p>
            <button
              onClick={fetchMerchantShops}
              className="mt-4 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white"
            >
              Try again
            </button>
          </div>
        </div>
      ) : shopDetails.length > 0 ? (
        <div className="space-y-4 p-4">
          {shopDetails.map((shop, index) => {
            const shopId =
              shop.id ?? shop.shop_id ?? shop.merchant_shop_id ?? index;

            const isExpanded = expandedShop === shopId;
            const kycStatus = shop.kyc_status || "Not available";

            return (
              <article
                key={shopId}
                className="overflow-hidden rounded-2xl border border-border bg-surface"
              >
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-border">
                      <svg
                        viewBox="0 0 24 24"
                        width="24"
                        height="24"
                        fill="none"
                        stroke="blue"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 10h18" />
                        <path d="M5 10v10h14V10" />
                        <path d="M3 10l2-6h14l2 6" />
                        <path d="M9 20v-6h6v6" />
                      </svg>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-base font-semibold text-text">
                        {shop.shop_name || `Shop ${index + 1}`}
                      </h3>
                      <p className="mt-1 break-words text-sm text-text-2">
                        {[shop.city_name, shop.state_name]
                          .filter(Boolean)
                          .join(", ") || "Address not available"}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${getKycStyle(shop.shop_status)}`}
                    >
                      {shop.shop_status || "N/A"}
                    </span>
                  </div>

                  <div className="mt-4 rounded-xl bg-border/50 px-3">
                    <DetailRow
                      label="Shop Address"
                      value={shop.full_address || "N/A"}
                    />
                    <DetailRow
                      label="Shop Type"
                      value={shop.shop_type || "N/A"}
                    />
                    <DetailRow
                      label="Pan"
                      value={shop.pan || "N/A"}
                      mono
                    />

                    {isExpanded && (
                      <>
                       {
                       shop.gst_number && ( 
                        <DetailRow
                          label="GST Number"
                          value={shop.gst_number || "N/A"}
                          mono
                        />)}
                        {shop.firm_register_num && (
                          <DetailRow
                            label="Firm Registration Number"
                            value={shop.firm_register_num}
                          />
                        )
                        }
                       {shop.cin && (
                          <DetailRow
                            label="CIN Number"
                            value={shop.cin}
                          />
                        )
                        }
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setExpandedShop(isExpanded ? null : shopId)
                    }
                    className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border text-sm font-semibold text-text"
                  >
                    {isExpanded ? "Show less" : "View all details"}

                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="p-4">
          <div className="rounded-2xl border border-border bg-surface px-5 py-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-border">
              <svg
                viewBox="0 0 24 24"
                width="28"
                height="28"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 10h18" />
                <path d="M5 10v10h14V10" />
                <path d="M3 10l2-6h14l2 6" />
              </svg>
            </div>

            <h3 className="mt-4 font-semibold text-text">
              No shops found
            </h3>
            <p className="mt-2 text-sm text-text-2">
              Your registered shop details will appear here.
            </p>

            <button
              type="button"
              onClick={fetchMerchantShops}
              className="mt-5 rounded-xl border border-border px-5 py-2.5 text-sm font-semibold"
            >
              Refresh
            </button>
          </div>
        </div>
      )}
    </>
  );
}