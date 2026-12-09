"use client";

import { useState } from "react";

export function ReportFilterSheet({
  open,
  onClose,
  showCategories = true,
  showStatus = true,
  statusTabLabel = "Payment status",
  showShopProvider = false,
  shops = [],
  providers = [],
  selectedShopId = "",
  onShopChange,
  selectedProviderId = "",
  onProviderChange,
  categories = [],
  statuses = [
    { id: "all", label: "All Status" },
    { id: "SUCCESS", label: "SUCCESS" },
    { id: "FAILED", label: "FAILED" },
    { id: "REFUND", label: "REFUND" },
  ],
  monthsFilter = [],
  selectedMonth,
  onMonthChange,
  selectedCategory,
  onCategoryChange,
  selectedStatus,
  onStatusChange,
  customFrom,
  onCustomFromChange,
  customTo,
  onCustomToChange,
  onReset,
  onApply,
}) {
  const [activeTab, setActiveTab] = useState("month");

  if (!open) return null;

  const hasCategories = showCategories && Array.isArray(categories) && categories.length > 0;
  const hasStatus = showStatus && Array.isArray(statuses) && statuses.length > 0;
  const hasShopProvider =
    showShopProvider &&
    ((Array.isArray(shops) && shops.length > 0) || (Array.isArray(providers) && providers.length > 0));
  const hasSidebarTabs = hasCategories || hasStatus || hasShopProvider;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/50 backdrop-blur-xs justify-end sm:justify-center items-center">
      <div className="w-full max-w-app md:max-w-2xl lg:max-w-2xl md:mt-10 lg:mt-10 bg-surface rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col max-h-[85vh] overflow-hidden animate-in slide-in-from-bottom duration-300">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
          <h2 className="font-display text-[16px] font-bold text-text-1">Filter Options</h2>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-full border border-border flex items-center justify-center text-text-3 active:scale-95"
          >
            ✕
          </button>
        </div>

        
        <div className="flex flex-1 overflow-hidden min-h-[320px]">
         
          {hasSidebarTabs && (
            <div className="w-[125px] flex-none border-r border-border bg-[#f8f9fc] flex flex-col">
              <button
                type="button"
                onClick={() => setActiveTab("month")}
                className={`px-3 py-3.5 text-left text-[13px] font-bold transition border-b border-border/40 ${
                  activeTab === "month"
                    ? "bg-surface text-primary border-l-4 border-l-primary"
                    : "text-text-2 hover:bg-page"
                }`}
              >
                Month
              </button>
              {hasCategories && (
                <button
                  type="button"
                  onClick={() => setActiveTab("categories")}
                  className={`px-3 py-3.5 text-left text-[13px] font-bold transition border-b border-border/40 ${
                    activeTab === "categories"
                      ? "bg-surface text-primary border-l-4 border-l-primary"
                      : "text-text-2 hover:bg-page"
                  }`}
                >
                  Categories
                </button>
              )}
              {hasStatus && (
                <button
                  type="button"
                  onClick={() => setActiveTab("status")}
                  className={`px-3 py-3.5 text-left text-[13px] font-bold transition border-b border-border/40 ${
                    activeTab === "status"
                      ? "bg-surface text-primary border-l-4 border-l-primary"
                      : "text-text-2 hover:bg-page"
                  }`}
                >
                  {statusTabLabel}
                </button>
              )}
              {hasShopProvider && (
                <button
                  type="button"
                  onClick={() => setActiveTab("shop_provider")}
                  className={`px-3 py-3.5 text-left text-[13px] font-bold transition border-b border-border/40 ${
                    activeTab === "shop_provider"
                      ? "bg-surface text-primary border-l-4 border-l-primary"
                      : "text-text-2 hover:bg-page"
                  }`}
                >
                  Shop &amp; Provider
                </button>
              )}
            </div>
          )}

         
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            
            {(!hasSidebarTabs || activeTab === "month") && (
              <div className="space-y-3">
                {/* Custom Date Option */}
                <label className="flex items-center justify-between border-b border-border/50 pb-2.5 cursor-pointer">
                  <span className="text-[13.5px] font-medium text-text-1">Custom date</span>
                  <input
                    type="radio"
                    name="monthFilter"
                    checked={selectedMonth === "custom"}
                    onChange={() => onMonthChange("custom")}
                    className="h-4 w-4 accent-primary"
                  />
                </label>

                {selectedMonth === "custom" && (
                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl border border-border bg-page">
                    <div>
                      <label className="block text-[11px] font-bold text-text-3 mb-1">From</label>
                      <input
                        type="date"
                        value={customFrom}
                        onChange={(e) => onCustomFromChange(e.target.value)}
                        className="w-full text-[12px] p-1.5 rounded-lg border border-border bg-surface outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-text-3 mb-1">To</label>
                      <input
                        type="date"
                        value={customTo}
                        onChange={(e) => onCustomToChange(e.target.value)}
                        className="w-full text-[12px] p-1.5 rounded-lg border border-border bg-surface outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* All Time Option */}
                <label className="flex items-center justify-between border-b border-border/50 pb-2.5 cursor-pointer">
                  <span className="text-[13.5px] font-medium text-text-1">All Time</span>
                  <input
                    type="radio"
                    name="monthFilter"
                    checked={selectedMonth === "all"}
                    onChange={() => onMonthChange("all")}
                    className="h-4 w-4 accent-primary"
                  />
                </label>

                {/* Dynamic Previous Months */}
                {monthsFilter.map((mObj, idx) => {
                  const label =
                    typeof mObj === "string"
                      ? mObj
                      : mObj.month_year || mObj.label || `Month ${idx + 1}`;
                  const isSelected =
                    typeof selectedMonth === "object" && selectedMonth?.month_year === label;

                  return (
                    <label
                      key={idx}
                      className="flex items-center justify-between border-b border-border/50 pb-2.5 cursor-pointer"
                    >
                      <span className="text-[13.5px] font-medium text-text-1">{label}</span>
                      <input
                        type="radio"
                        name="monthFilter"
                        checked={isSelected}
                        onChange={() => onMonthChange(mObj)}
                        className="h-4 w-4 accent-primary"
                      />
                    </label>
                  );
                })}
              </div>
            )}

            {/* 2. CATEGORIES TAB */}
            {hasSidebarTabs && activeTab === "categories" && hasCategories && (
              <div className="space-y-3">
                <label className="flex items-center justify-between border-b border-border/50 pb-2.5 cursor-pointer">
                  <span className="text-[13.5px] font-medium text-text-1">All Categories</span>
                  <input
                    type="radio"
                    name="categoryFilter"
                    checked={selectedCategory === "all"}
                    onChange={() => onCategoryChange("all")}
                    className="h-4 w-4 accent-primary"
                  />
                </label>

                {categories.map((cat, idx) => {
                  const catId = typeof cat === "object" ? (cat.id ?? cat.value ?? cat.name) : cat;
                  const catLabel = typeof cat === "object" ? (cat.name || cat.label || catId) : cat;
                  if (catId === "all") return null;

                  return (
                    <label
                      key={catId || idx}
                      className="flex items-center justify-between border-b border-border/50 pb-2.5 cursor-pointer"
                    >
                      <span className="text-[13.5px] font-medium text-text-1">{catLabel}</span>
                      <input
                        type="radio"
                        name="categoryFilter"
                        checked={selectedCategory === catId}
                        onChange={() => onCategoryChange(catId)}
                        className="h-4 w-4 accent-primary"
                      />
                    </label>
                  );
                })}
              </div>
            )}

            {/* 3. PAYMENT STATUS TAB */}
            {hasSidebarTabs && activeTab === "status" && hasStatus && (
              <div className="space-y-3">
                {statuses.map((st) => {
                  const stId = typeof st === "object" ? st.id : st;
                  const stLabel = typeof st === "object" ? st.label : st;

                  return (
                    <label
                      key={stId}
                      className="flex items-center justify-between border-b border-border/50 pb-2.5 cursor-pointer"
                    >
                      <span className="text-[13.5px] font-medium text-text-1">{stLabel}</span>
                      <input
                        type="radio"
                        name="statusFilter"
                        checked={selectedStatus === stId}
                        onChange={() => onStatusChange(stId)}
                        className="h-4 w-4 accent-primary"
                      />
                    </label>
                  );
                })}
              </div>
            )}
            {/* 4. SHOP & PROVIDER TAB */}
            {hasSidebarTabs && activeTab === "shop_provider" && hasShopProvider && (
              <div className="space-y-4">
                {Array.isArray(shops) && shops.length > 0 && (
                  <div>
                    <label className="block text-[11.5px] font-bold text-text-3 mb-1.5">
                      Shop
                    </label>
                    <select
                      value={selectedShopId}
                      onChange={(e) => onShopChange && onShopChange(e.target.value)}
                      className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-[13px] font-medium text-text-1 outline-none focus:border-primary"
                    >
                      <option value="">All Shops</option>
                      {shops.map((s, idx) => {
                        const sId = String(s?.id ?? s?.shop_id ?? idx);
                        const sName = s?.shop_name || s?.name || `Shop ${sId}`;
                        return (
                          <option key={sId} value={sId}>
                            {sName}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                {Array.isArray(providers) && providers.length > 0 && (
                  <div>
                    <label className="block text-[11.5px] font-bold text-text-3 mb-1.5">
                      Service Provider
                    </label>
                    <select
                      value={selectedProviderId}
                      onChange={(e) => onProviderChange && onProviderChange(e.target.value)}
                      className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-[13px] font-medium text-text-1 outline-none focus:border-primary"
                    >
                      <option value="">All Providers</option>
                      {providers.map((p, idx) => {
                        const pId = String(p?.id ?? p?.provider_id ?? idx);
                        const pName = p?.api_name || p?.name || p?.provider_name || `Provider ${pId}`;
                        return (
                          <option key={pId} value={pId}>
                            {pName}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="flex items-center gap-3 border-t border-border bg-surface p-3.5">
          <button
            type="button"
            onClick={onReset}
            className="flex-1 rounded-xl border border-border bg-page py-3 text-[13.5px] font-bold text-text-2 active:scale-98 transition"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={onApply}
            className="flex-1 rounded-xl bg-primary py-3 text-[13.5px] font-bold text-white shadow-xs active:scale-98 transition"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  );
}
