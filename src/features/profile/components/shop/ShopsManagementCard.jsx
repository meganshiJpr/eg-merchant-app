"use client";

import { useState } from "react";
import { ShopItemCard } from "./ShopItemCard";

export function ShopsManagementCard({
  shops = [],
   totalShops ,
  isEnableMultipleShop,
  loading = false,
  onAddShop,
  onVerifyImage,
  onVerifyVideo,
  onViewDetails,
  onRetryShopDetails,
}) {
  const [isCardCollapsed, setIsCardCollapsed] = useState(false);

  const totalShopsCount = shops.length;

  return (
    <div className="rounded-3xl border border-border bg-surface p-4 sm:p-5 shadow-2xs transition">
      {/* Outer Card Header */}
      <div className="flex items-center justify-between gap-3">
        {/* Left: Icon & Title */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-violet-soft text-violet">
            <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current">
              <path d="M4 4h16l1 5a3 3 0 0 1-6 0 3 3 0 0 1-5 0 3 3 0 0 1-6 0Zm1 8a4.5 4.5 0 0 0 4-1 4.5 4.5 0 0 0 6 0 4.5 4.5 0 0 0 4 1v8H5Z" />
            </svg>
          </div>

          <div>
            <h3 className="font-display text-[12px] font-bold text-text">
              Add Shops
            </h3>
            <p className="text-[11px] text-text-3 font-medium">
              {loading
                ? "Loading shops..."
                : totalShops > 0
                ? `You have added ${totalShops} shop${
                    totalShops === 1 ? "" : "s"
                  }`
                : "No shops registered yet"}
            </p>
          </div>
        </div>

        {/* Right: + Add Shop Button & Collapse Chevron */}
    {
      isEnableMultipleShop && (
          <div className="flex items-center">
        <button
          type="button"
          onClick={onAddShop}
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold text-primary hover:bg-primary/20 active:scale-95 transition cursor-pointer shadow-2xs"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[12px] font-bold text-white">
            +
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsCardCollapsed((prev) => !prev)}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-text-3 hover:bg-surface-2 hover:text-text transition cursor-pointer"
          aria-label="Toggle all shops"
        >
          <svg
            viewBox="0 0 24 24"
            className={`h-5 w-5 fill-current transition-transform duration-200 ${
              isCardCollapsed ? "rotate-180" : ""
            }`}
          >
            <path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6z" />
          </svg>
        </button>
      </div>
      )
    }
      </div>

      {/* Outer Card Body: List of Shops */}
      {!isCardCollapsed && (
        <div className="mt-4 flex flex-col gap-3">
          {loading ? (
            <div className="flex h-24 items-center justify-center rounded-2xl border border-dashed border-border bg-surface-2/40 text-[13px] font-medium text-text-3">
              <span className="h-4 w-4 mr-2 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              Loading registered shops...
            </div>
          ) : totalShopsCount === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-2/40 p-6 text-center">
              <p className="text-[13px] font-bold text-text">
                No shops added yet
              </p>
              <p className="mt-1 max-w-xs text-[11px] text-text-3">
                Register your business outlet and complete shop details to
                verify photo and video KYC.
              </p>
              <button
                type="button"
                onClick={onAddShop}
                className="mt-3 rounded-xl bg-primary px-4 py-1.5 text-[12px] font-bold text-white shadow-xs hover:bg-primary-hover active:scale-95 transition cursor-pointer"
              >
                + Register First Shop
              </button>
            </div>
          ) : (
            shops.map((shop, idx) => (
              <ShopItemCard
                key={shop?.shop_id || shop?.id || `shop-${idx}`}
                shop={shop}
                defaultExpanded={idx === 0}
                onVerifyImage={onVerifyImage}
                onVerifyVideo={onVerifyVideo}
                onViewDetails={onViewDetails}
                onRetryShopDetails={onRetryShopDetails}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
