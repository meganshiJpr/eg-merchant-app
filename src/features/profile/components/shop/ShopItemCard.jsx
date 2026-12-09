"use client";

import { useState } from "react";

export function ShopItemCard({
  shop,
  onVerifyImage,
  onVerifyVideo,
  onViewDetails,
  onRetryShopDetails,
  defaultExpanded = false,
}) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  // Normalize statuses
  const normalizeStatus = (statusStr) => {
    const s = String(statusStr || "").trim().toLowerCase();
    if (["approved", "verified", "1", "success", "active"].includes(s)) return "Verified";
    if (["processing", "in_progress", "under_review", "review"].includes(s)) return "Processing";
    if (["rejected", "declined", "failed"].includes(s)) return "Rejected";
    return "Pending";
  };

  const shopId = shop?.shop_id || shop?.id;

  const rawShopStatus = shop?.shop_status || "Pending";
  const normalizedShopStatus = normalizeStatus(rawShopStatus);

  const imageStatus = normalizeStatus(
    shop?.shop_image_status ||
    shop?.image_kyc_status ||
    shop?.image_status ||
    (typeof window !== "undefined" ? localStorage.getItem(`eg_shop_image_status_${shopId}`) : null)
  );

  const videoStatus = normalizeStatus(
    shop?.shop_video_status ||
    shop?.video_kyc_status ||
    shop?.video_status ||
    (typeof window !== "undefined" ? localStorage.getItem(`eg_shop_video_status_${shopId}`) : null)
  );

  const isShopApproved = normalizedShopStatus === "Verified";
  const isImageApproved = imageStatus === "Verified";
  const isVideoApproved = videoStatus === "Verified";
  const isBothVerified = isImageApproved && isVideoApproved;

  const overallShopStatus =
    normalizedShopStatus === "Rejected"
      ? "Rejected"
      : isBothVerified
      ? "Verified"
      : normalizedShopStatus === "Processing"
      ? "Processing"
      : "Pending";

  return (
    <div className="rounded-2xl border border-border/80 bg-surface shadow-2xs transition hover:border-border">
      {/* Shop Header Row */}
      <div className="flex items-center justify-between p-2 gap-3">
        {/* Left: Thumbnail & Shop Info */}
        <div
          onClick={() => {
            if (onViewDetails) {
              onViewDetails(shop);
            } else {
              setIsExpanded((prev) => !prev);
            }
          }}
          className="flex items-center gap-3 cursor-pointer group flex-1 min-w-0"
          title="Click to view shop details"
        >
          {/* Shop Storefront Avatar */}
          <div className="relative flex h-10 w-10 flex-none items-center justify-center overflow-hidden rounded-xl bg-primary-soft/40 border border-border/50 text-primary">
            {shop?.shop_image || shop?.photo_url || shop?.thumbnail ? (
              <img
                src={shop.shop_image }
                alt={shop?.shop_name || "Shop"}
                className="h-full w-full object-cover"
              />
            ) : (
              <svg viewBox="0 0 24 24" className="h-6 w-6 fill-primary">
                <path d="M4 4h16l1 5a3 3 0 0 1-6 0 3 3 0 0 1-5 0 3 3 0 0 1-6 0Zm1 8a4.5 4.5 0 0 0 4-1 4.5 4.5 0 0 0 6 0 4.5 4.5 0 0 0 4 1v8H5Z" />
              </svg>
            )}
          </div>

          <div className="min-w-0">
            <h4 className="font-display text-[14px] font-bold text-text truncate group-hover:text-primary transition">
              {shop?.shop_name || `Shop #${shop?.shop_id || shop?.id || 1}`}
            </h4>
            <p className="text-[12px] text-text-3 font-medium truncate">
              {[shop?.city_name, shop?.state_name].filter(Boolean).join(", ") ||
                [shop?.city, shop?.state].filter(Boolean).join(", ") ||
                shop?.full_address ||
                shop?.shop_type ||
                "Location not specified"}
            </p>
          </div>
        </div>

        {/* Right: Overall Status & Accordion Chevron */}
        <div className="flex items-center gap-2 flex-none">
          {overallShopStatus === "Verified" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-teal-soft px-3 py-1 text-[11px] font-bold text-teal">
              Shop Verified
            </span>
          ) : overallShopStatus === "Rejected" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-bold text-accent">
              Rejected
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-soft px-3 py-1 text-[11px] font-bold text-orange">
              Pending
            </span>
          )}

          {/* Chevron Toggle */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded((prev) => !prev);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-text-3 hover:bg-surface-2 hover:text-text transition cursor-pointer"
            aria-label="Toggle details"
          >
            <svg
              viewBox="0 0 24 24"
              className={`h-5 w-5 fill-current transition-transform duration-200 ${
                isExpanded ? "rotate-180" : ""
              }`}
            >
              <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
            </svg>
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-border/60 bg-surface-2/40 px-3 py-4 sm:px-4 rounded-b-2xl ">
          <div className="grid grid-cols-3 divide-y sm:divide-y-0 sm:grid-cols-3 sm:divide-x divide-border/60 gap-3 sm:gap-0">
            {/* 1. Shop Image KYC Tile */}
            <div className="flex flex-col items-center justify-center text-center p-1 pt-2 sm:pt-1">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-soft text-teal">
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                  <circle cx="12" cy="12" r="3.2" />
                  <path d="M9 2L7.17 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2h-3.17L15 2H9zm3 15c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5z" />
                </svg>
              </div>

              <span className="mt-2 text-[10px] font-bold text-text">
                Shop Image KYC
              </span>

              <div className="mt-1.5 flex flex-col items-center gap-1">
                {!isShopApproved ? (
                  <div className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      disabled
                      className="rounded-xl bg-surface-2 border border-border/80 px-2 py-1 font-display text-[9px] font-bold text-text-3 opacity-60 cursor-not-allowed"
                      title="Requires Shop Details Approval first"
                    >
                      Verify Now
                    </button>
                    <span className="text-[9px] text-text-3 font-medium">
                      ● Awaiting Shop Approval
                    </span>
                  </div>
                ) : imageStatus === "Verified" ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-teal">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 fill-current">
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Verified
                  </span>
                ) : imageStatus === "Processing" ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-orange">
                    ● Processing
                  </span>
                ) : imageStatus === "Rejected" ? (
                  <div className="flex flex-col items-center gap-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-accent">
                      ✕ Rejected
                    </span>
                    <span className="text-[7px] text-red-600 font-medium">
                        Reason: {shop?.shop_image_message}
                    </span>
                    <button
                      type="button"
                      onClick={() => onVerifyImage && onVerifyImage(shop)}
                      className="rounded-xl bg-accent px-2 py-1 text-[10px] font-bold text-white shadow-xs hover:opacity-95 active:scale-95 transition cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onVerifyImage && onVerifyImage(shop)}
                      className="rounded-xl bg-primary px-2 py-1 font-display text-[9px] font-bold text-white shadow-xs hover:bg-primary-hover active:scale-95 transition cursor-pointer"
                    >
                      Verify Now
                    </button>
                    <span className="text-[10px] text-text-3 font-medium">
                      ● Pending
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Shop Video KYC Tile */}
            <div className="flex flex-col items-center justify-center text-center p-1 pt-2 sm:pt-1 ">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-soft text-teal">
                <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current">
                  <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z" />
                </svg>
              </div>

              <span className="mt-2 text-[10px] font-bold text-text">
                Shop Video KYC
              </span>

              <div className="mt-1.5 flex flex-col items-center gap-1">
                {!isShopApproved ? (
                  <div className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      disabled
                      className="rounded-xl bg-surface-2 border border-border/80 px-2 py-1 font-display text-[9px] font-bold text-text-3 opacity-60 cursor-not-allowed"
                      title="Requires Shop Details Approval first"
                    >
                      Verify Now
                    </button>
                    <span className="text-[9px] text-text-3 font-medium">
                      ● Awaiting Shop Approval
                    </span>
                  </div>
                ) : !isImageApproved ? (
                  <div className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      disabled
                      className="rounded-xl bg-surface-2 border border-border/80 px-2 py-1 font-display text-[10px] font-bold text-text-3 opacity-60 cursor-not-allowed"
                      title="Complete and get Shop Image KYC approved first"
                    >
                      Verify Now
                    </button>
                    <span className="text-[9px] text-text-3 font-medium">
                      ● Image Required
                    </span>
                  </div>
                ) : videoStatus === "Verified" ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 fill-current">
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Verified
                  </span>
                ) : videoStatus === "Processing" ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-orange">
                    ● Processing
                  </span>
                ) : videoStatus === "Rejected" ? (
                  <div className="flex flex-col items-center gap-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-accent">
                      ✕ Rejected
                    </span>
                    <span className="text-[7px] text-red-600 font-medium">
                        Reason: {shop?.shop_video_message}
                    </span>
                    <button
                      type="button"
                      onClick={() => onVerifyVideo && onVerifyVideo(shop)}
                      className="rounded-xl bg-accent px-2 py-1 text-[10px] font-bold text-white shadow-xs hover:opacity-95 active:scale-95 transition cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onVerifyVideo && onVerifyVideo(shop)}
                      className="rounded-xl bg-primary px-2 py-1 font-display text-[9px] font-bold text-white shadow-xs hover:bg-primary-hover active:scale-95 transition cursor-pointer"
                    >
                      Verify Now
                    </button>
                    <span className="text-[10px] text-text-3 font-medium">
                      ● Pending
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Shop Status Tile */}
            <div className="flex flex-col items-center justify-center text-center p-1 pt-3 sm:pt-1">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-full ${
                  isShopApproved
                    ? "bg-teal-soft text-teal"
                    : normalizedShopStatus === "Rejected"
                    ? "bg-accent-soft text-accent"
                    : "bg-orange-soft text-orange"
                }`}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                  <path d="M20 4H4v2h16V4zm1 10v-2l-1-5H4l-1 5v2h1v6h10v-6h4v6h2v-6h1zm-9 4H6v-4h6v4z" />
                </svg>
              </div>

              <span className="mt-2 text-[10px] font-bold text-text">
                Shop Status
              </span>

              <div className="mt-1.5 flex flex-col items-center gap-1">
                {isShopApproved ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal">
                    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 fill-current">
                      <path
                        fillRule="evenodd"
                        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                    Approved
                  </span>
                ) : normalizedShopStatus === "Processing" ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-orange">
                    ● Processing
                  </span>
                ) : normalizedShopStatus === "Rejected" ? (
                  <div className="flex flex-col items-center gap-1">
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-accent">
                      ✕ Rejected
                    </span>
                    <button
                      type="button"
                      onClick={() => onRetryShopDetails && onRetryShopDetails(shop)}
                      className="rounded-xl bg-accent px-2 py-1 text-[10px] font-bold text-white shadow-xs hover:opacity-95 active:scale-95 transition cursor-pointer"
                    >
                      Retry
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] text-text-3 font-medium">
                    ● Pending
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
