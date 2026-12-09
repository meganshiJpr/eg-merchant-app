"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { fetchAepsTransactions } from "@/features/aeps-wallet/api";
import { getMerchantShopsList } from "@/features/aeps/api";
import { generateMonthsList } from "@/utils/transaction";

const VALID_AEPS_SERVICE_TYPES = new Set([
  "cash_withdrawal",
  "balance_enquiry",
  "mini_statement",
  "cash_deposit",
  "upi_cash_withdrawal",
]);

function resolveInitialCategory(initialType) {
  if (VALID_AEPS_SERVICE_TYPES.has(initialType)) return initialType;
  return "all";
}

export function useAepsTransactions({ initialType = "all" } = {}) {
  const initialCategory = resolveInitialCategory(initialType);

  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const [previousMonthsFilter, setPreviousMonthsFilter] = useState([]);
  const [shops, setShops] = useState([]);
  const [providers, setProviders] = useState([]);

  const [keyword, setKeyword] = useState("");
  const [activeCategory, setActiveCategory] = useState(initialCategory);

  const [appliedFilters, setAppliedFilters] = useState({
    from: "",
    to: "",
    service_type: VALID_AEPS_SERVICE_TYPES.has(initialCategory) ? initialCategory : "",
    status: "",
    shop_id: "",
    provider_id: "",
    keyword: "",
  });

  const loadingRef = useRef(false);
  const requestIdRef = useRef(0);
  const isFirstDebounceRef = useRef(true);

  // Load shops & providers once for Filter Sheet dropdowns (both stay empty "" by default)
  useEffect(() => {
    let active = true;
    async function loadMeta() {
      try {
        const res = await getMerchantShopsList();
        if (!active) return;
        const shopList = res?.response?.data?.shops ?? res?.data?.shops ?? [];
        const providerList =
          res?.response?.data?.aeps_service_provider ??
          res?.data?.aeps_service_provider ??
          [];
        if (Array.isArray(shopList)) setShops(shopList);
        if (Array.isArray(providerList)) setProviders(providerList);
      } catch (err) {
        console.warn("Could not load shops/providers for report filters:", err);
      }
    }
    loadMeta();
    return () => {
      active = false;
    };
  }, []);

  const loadTransactions = useCallback(async (pageNum, filters, isAppend = false) => {
    if (isAppend && loadingRef.current) return;

    const currentReqId = ++requestIdRef.current;
    loadingRef.current = true;

    if (isAppend) {
      setLoadingMore(true);
    } else {
      setLoading(true);
      setError(null);
    }

    try {
      const res = await fetchAepsTransactions({
        page: pageNum,
        from: filters.from || "",
        to: filters.to || "",
        keyword: filters.keyword || "",
        service_type: filters.service_type || "",
        status: filters.status || "",
        shop_id: filters.shop_id || "",
        provider_id: filters.provider_id || "",
      });

      if (currentReqId !== requestIdRef.current) return;

      let parsedRes = res;
      if (typeof parsedRes === "string") {
        try {
          parsedRes = JSON.parse(parsedRes);
        } catch {
          parsedRes = [];
        }
      }

      let parsedDataField = parsedRes?.data;
      if (typeof parsedDataField === "string") {
        try {
          parsedDataField = JSON.parse(parsedDataField);
        } catch {
          parsedDataField = [];
        }
      }

      const list = Array.isArray(parsedRes)
        ? parsedRes
        : Array.isArray(parsedDataField)
          ? parsedDataField
          : Array.isArray(parsedDataField?.data)
            ? parsedDataField.data
            : Array.isArray(parsedRes?.transactions)
              ? parsedRes.transactions
              : Array.isArray(parsedRes?.history_data)
                ? parsedRes.history_data
                : [];

      if (isAppend) {
        setItems((prev) => [...prev, ...list]);
      } else {
        setItems(list);
      }

      if (Array.isArray(parsedRes?.previousMonthsFilter) && parsedRes.previousMonthsFilter.length > 0) {
        setPreviousMonthsFilter(parsedRes.previousMonthsFilter);
      } else if (typeof parsedRes?.previousMonthsFilter === "number" && parsedRes.previousMonthsFilter > 0) {
        setPreviousMonthsFilter(generateMonthsList(parsedRes.previousMonthsFilter));
      } else {
        setPreviousMonthsFilter((prev) => (prev.length === 0 ? generateMonthsList(12) : prev));
      }

      const remainingNum =
        parsedRes?.remaining_pages !== undefined ? Number(parsedRes.remaining_pages) : null;
      const totalPages = parsedRes?.total_pages ? Number(parsedRes.total_pages) : null;

      if (remainingNum !== null && !isNaN(remainingNum)) {
        setHasMore(remainingNum > 0);
      } else if (totalPages) {
        setHasMore(pageNum < totalPages);
      } else {
        setHasMore(list.length > 0);
      }

      setPage(Number(parsedRes?.page) || pageNum);
    } catch (err) {
      if (currentReqId !== requestIdRef.current) return;
      console.error("useAepsTransactions load error:", err);
      if (!isAppend) {
        setError(err?.data?.message || err?.message || "Failed to load AEPS transactions.");
      }
    } finally {
      if (currentReqId === requestIdRef.current) {
        setLoading(false);
        setLoadingMore(false);
        loadingRef.current = false;
      }
    }
  }, []);

  // Debounce keyword updates into appliedFilters
  useEffect(() => {
    if (isFirstDebounceRef.current) {
      isFirstDebounceRef.current = false;
      return;
    }

    const timer = setTimeout(() => {
      const trimmed = keyword.trim();
      setAppliedFilters((prev) =>
        prev.keyword === trimmed ? prev : { ...prev, keyword: trimmed }
      );
    }, 400);

    return () => clearTimeout(timer);
  }, [keyword]);

  // Fetch page 1 whenever filters change
  useEffect(() => {
    loadTransactions(1, appliedFilters, false);
  }, [appliedFilters, loadTransactions]);

  const selectCategory = useCallback((catId) => {
    setActiveCategory(catId);
    setAppliedFilters((prev) => ({
      ...prev,
      service_type: VALID_AEPS_SERVICE_TYPES.has(catId) ? catId : "",
    }));
  }, []);

  const setDateRange = useCallback(({ from = "", to = "" }) => {
    setAppliedFilters((prev) => ({
      ...prev,
      from,
      to,
    }));
  }, []);

  const applyFilters = useCallback(
    ({ from = "", to = "", category = "all", status = "", shop_id = "", provider_id = "" }) => {
      setActiveCategory(category);
      setAppliedFilters((prev) => ({
        ...prev,
        from,
        to,
        service_type: VALID_AEPS_SERVICE_TYPES.has(category) ? category : "",
        status: status === "all" ? "" : status,
        shop_id,
        provider_id,
      }));
    },
    []
  );

  const resetFilters = useCallback(() => {
    setKeyword("");
    setActiveCategory("all");
    setAppliedFilters({
      from: "",
      to: "",
      service_type: "",
      status: "",
      shop_id: "",
      provider_id: "",
      keyword: "",
    });
  }, []);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore || loadingRef.current) return;
    loadTransactions(page + 1, appliedFilters, true);
  }, [loading, loadingMore, hasMore, page, appliedFilters, loadTransactions]);

  const refresh = useCallback(() => {
    loadTransactions(1, appliedFilters, false);
  }, [appliedFilters, loadTransactions]);

  return {
    items,
    loading,
    loadingMore,
    error,
    hasMore,
    activeCategory,
    selectCategory,
    previousMonthsFilter,
    shops,
    providers,
    keyword,
    setKeyword,
    appliedFilters,
    setDateRange,
    applyFilters,
    resetFilters,
    loadMore,
    refresh,
  };
}
