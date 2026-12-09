"use client";

import React, { useState, useRef, useEffect } from "react";

export default function AepsShopSelector({
  shops = [],
  selectedShopId = "",
  onSelectShop,
  loading = false,
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const currentShop = shops.find(
    (s, idx) => String(s.id ?? s.shop_id ?? idx) === String(selectedShopId)
  );

  const shopName =
    currentShop?.shop_name ??
    currentShop?.shopName ??
    currentShop?.name ??
    (shops.length > 0 ? "Select Shop" : "Loading...");

  return (
    <div className="relative inline-block text-left" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={loading || shops.length === 0}
        aria-expanded={open}
        className="flex items-center gap-2 rounded-2xl border border-slate-100 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 shadow-md transition hover:bg-slate-50 focus:outline-none disabled:opacity-60 cursor-pointer"
      >
        {/* Store Icon */}
        <svg
          className="size-4 text-[#0112FE] shrink-0"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
        >
          <path d="M4 4h16c1.1 0 2 .9 2 2v1h-2V6H4v1H2V6c0-1.1.9-2 2-2zm-2 5h20v2c0 1.1-.9 2-2 2h-1c-.55 0-1-.45-1-1v-1H6v1c0 .55-.45 1-1 1H4c-1.1 0-2-.9-2-2V9zm3 6h14v5c0 .55-.45 1-1 1H6c-.55 0-1-.45-1-1v-5zm3 2v3h6v-3H8z" />
        </svg>

        <span className="whitespace-nowrap text-xs font-semibold text-slate-800">
          {selectedShopId ? shopName : "Select Shop"}
        </span>

        {/* Chevron Icon */}
        <svg
          className={`size-3 text-[#0112FE] duration-200 ${
            open ? "rotate-180" : ""
          }`}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-52 sm:w-36 rounded-2xl border border-slate-100 bg-white py-2 shadow-2xl transition-all">
          <div className="max-h-60 overflow-y-auto">
            {shops.length === 0 ? (
              <div className="px-4 py-2 text-xs text-slate-400">
                No shops available
              </div>
            ) : (
              shops.map((shop, index) => {
                const id = String(shop.id ?? shop.shop_id ?? index);
                const isSelected = String(selectedShopId) === id;
                const name =
                  shop.shop_name ??
                  shop.shopName ??
                  shop.name ??
                  `Shop ${index + 1}`;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      if (typeof onSelectShop === "function") {
                        onSelectShop(id);
                      }
                      setOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-xs text-left transition cursor-pointer ${
                      isSelected
                        ? "text-[#0112FE] font-bold"
                        : "text-slate-700 hover:bg-slate-50 font-medium"
                    }`}
                  >
                    <span className="w-4 shrink-0 flex items-center justify-center">
                      {isSelected ? (
                        <svg
                          className="size-3.5 text-[#0112FE]"
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      ) : null}
                    </span>
                    <span className="truncate">{name}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
