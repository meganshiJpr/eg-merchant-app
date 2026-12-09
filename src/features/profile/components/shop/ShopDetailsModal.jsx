"use client";

export function ShopDetailsModal({ isOpen, shop, onClose }) {
  if (!isOpen || !shop) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-md rounded-3xl bg-surface p-5 sm:p-6 shadow-2xl border border-border">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                <path d="M4 4h16l1 5a3 3 0 0 1-6 0 3 3 0 0 1-5 0 3 3 0 0 1-6 0Zm1 8a4.5 4.5 0 0 0 4-1 4.5 4.5 0 0 0 6 0 4.5 4.5 0 0 0 4 1v8H5Z" />
              </svg>
            </div>
            <div>
              <h3 className="font-display text-[15px] font-bold text-text truncate">
                {shop.shop_name || "Shop Details"}
              </h3>
              <p className="text-[11px] text-text-3 font-medium">
                Outlet ID #{shop.id || shop.shop_id || 1}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-text-3 hover:bg-surface-2 hover:text-text transition cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="mt-4 flex flex-col gap-3 max-h-[60vh] overflow-y-auto pr-1">
          {/* Constitution & Reg No */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-surface-2/60 p-3 text-[12px]">
            <div>
              <span className="text-[10px] uppercase font-bold text-text-3">
                Shop Type / Constitution
              </span>
              <p className="font-bold text-text mt-0.5">
                {shop.shop_type || "Sole Proprietorship"}
              </p>
            </div>

            {(shop.registration_number || shop.cin || shop.firm_reg_no || shop.firm_register_num) && (
              <div>
                <span className="text-[10px] uppercase font-bold text-text-3">
                  Registration / CIN No.
                </span>
                <p className="font-mono font-bold text-text mt-0.5 uppercase">
                  {shop.registration_number || shop.cin || shop.firm_reg_no || shop.firm_register_num}
                </p>
              </div>
            )}
          </div>

          {/* Tax IDs: PAN & GST */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-surface-2/60 p-3 text-[12px]">
            <div>
              <span className="text-[10px] uppercase font-bold text-text-3">
                PAN Card
              </span>
              <p className="font-mono font-bold text-text mt-0.5 uppercase">
                {shop.pan || shop.pan_number || "Not Provided"}
              </p>
            </div>

            <div>
              <span className="text-[10px] uppercase font-bold text-text-3">
                GST Number
              </span>
              <p className="font-mono font-bold text-text mt-0.5 uppercase">
                {shop.gst_number || "Not Registered"}
              </p>
            </div>
          </div>

          {/* Location Details */}
          <div className="rounded-2xl bg-surface-2/60 p-3 text-[12px]">
            <span className="text-[10px] uppercase font-bold text-text-3">
              Location / Address
            </span>
            <p className="font-medium text-text mt-1 leading-relaxed">
              {[
                shop.full_address || shop.base_address,
                shop.city_name || shop.city,
                shop.state_name || shop.state,
              ]
                .filter(Boolean)
                .join(", ") || "Address not provided"}
            </p>

            {(shop.latitude || shop.lat) && (
              <p className="mt-1.5 text-[10px] text-text-3 font-mono">
                GPS: {shop.latitude || shop.lat}, {shop.longitude || shop.lon || shop.long}
              </p>
            )}
          </div>

          {/* KYC Status Summary */}
          <div className="rounded-2xl border border-border/80 p-3">
            <span className="text-[11px] font-bold text-text">
              Verification Status
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[11px]">
              <div className="rounded-xl bg-surface-2 p-2">
                <span className="block text-[10px] text-text-3 font-medium">Image</span>
                <span className="font-bold text-teal mt-0.5 block">
                  {shop.shop_image_status || shop.image_kyc_status || shop.image_status || "Pending"}
                </span>
              </div>
              <div className="rounded-xl bg-surface-2 p-2">
                <span className="block text-[10px] text-text-3 font-medium">Video</span>
                <span className="font-bold text-teal mt-0.5 block">
                  {shop.shop_video_status || shop.video_kyc_status || shop.video_status || "Pending"}
                </span>
              </div>
              <div className="rounded-xl bg-surface-2 p-2">
                <span className="block text-[10px] text-text-3 font-medium">Shop</span>
                <span className="font-bold text-teal mt-0.5 block">
                  {shop.shop_status || "Processing"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="mt-5">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-surface-2 py-2.5 font-display text-[13px] font-bold text-text hover:bg-border/60 transition cursor-pointer"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
}
