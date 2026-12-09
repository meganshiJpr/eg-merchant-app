"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { fetchAepsLedger } from "@/features/aeps-wallet/api";
import { generateMonthsList } from "@/utils/transaction";

export function useAepsLedger({ refreshTrigger = 0 } = {}) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const [previousMonthsFilter, setPreviousMonthsFilter] = useState([]);
  const [keyword, setKeyword] = useState("");

  const [appliedFilters, setAppliedFilters] = useState({
    from: "",
    to: "",
    type: "",
    keyword: "",
  });

  const loadingRef = useRef(false);
  const requestIdRef = useRef(0);
  const isFirstDebounceRef = useRef(true);

  const loadLedger = useCallback(async (pageNum, filters, isAppend = false) => {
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
      const res = await fetchAepsLedger({
        page: pageNum,
        from: filters.from || "",
        to: filters.to || "",
        keyword: filters.keyword || "",
        type: filters.type || "",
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
            : Array.isArray(parsedRes?.history_data)
              ? parsedRes.history_data
              : [];

      if (isAppend) {
        setItems((prev) => [...prev, ...list]);
      } else {
        setItems(list);
      }

      if (Array.isArray(res?.previousMonthsFilter) && res.previousMonthsFilter.length > 0) {
        setPreviousMonthsFilter(res.previousMonthsFilter);
      } else if (typeof res?.previousMonthsFilter === "number" && res.previousMonthsFilter > 0) {
        setPreviousMonthsFilter(generateMonthsList(res.previousMonthsFilter));
      } else {
        setPreviousMonthsFilter((prev) => (prev.length === 0 ? generateMonthsList(12) : prev));
      }

      const remainingNum =
        res?.remaining_pages !== undefined ? Number(res.remaining_pages) : null;
      const totalPages = res?.total_pages ? Number(res.total_pages) : null;

      if (remainingNum !== null && !isNaN(remainingNum)) {
        setHasMore(remainingNum > 0);
      } else if (totalPages) {
        setHasMore(pageNum < totalPages);
      } else {
        setHasMore(list.length > 0);
      }

      setPage(Number(res?.page) || pageNum);
    } catch (err) {
      if (currentReqId !== requestIdRef.current) return;
      console.error("useAepsLedger load error:", err);
      if (!isAppend) {
        setError(err?.data?.message || err?.message || "Failed to load AEPS wallet ledger.");
      }
    } finally {
      if (currentReqId === requestIdRef.current) {
        setLoading(false);
        setLoadingMore(false);
        loadingRef.current = false;
      }
    }
  }, []);

  // Debounce keyword updates into appliedFilters (skip redundant initial mount run)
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

  // Fetch page 1 whenever applied filters or refreshTrigger changes
  useEffect(() => {
    loadLedger(1, appliedFilters, false);
  }, [appliedFilters, refreshTrigger, loadLedger]);

  const applyFilters = useCallback(({ from = "", to = "", type = "" }) => {
    setAppliedFilters((prev) => ({
      ...prev,
      from,
      to,
      type,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setKeyword("");
    setAppliedFilters({
      from: "",
      to: "",
      type: "",
      keyword: "",
    });
  }, []);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore || loadingRef.current) return;
    loadLedger(page + 1, appliedFilters, true);
  }, [loading, loadingMore, hasMore, page, appliedFilters, loadLedger]);

  const refresh = useCallback(() => {
    loadLedger(1, appliedFilters, false);
  }, [appliedFilters, loadLedger]);

  return {
    items,
    loading,
    loadingMore,
    error,
    hasMore,
    previousMonthsFilter,
    keyword,
    setKeyword,
    appliedFilters,
    applyFilters,
    resetFilters,
    loadMore,
    refresh,
  };
}
