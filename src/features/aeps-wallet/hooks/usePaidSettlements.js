"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  fetchSettledCommissionsBank,
  fetchSettledCommissionsWallet,
} from "@/features/aeps-wallet/api";
import { generateMonthsList } from "@/utils/transaction";

function extractList(parsedRes) {
  let parsedDataField = parsedRes?.data;
  if (typeof parsedDataField === "string") {
    try {
      parsedDataField = JSON.parse(parsedDataField);
    } catch {
      parsedDataField = null;
    }
  }

  const candidates = [
    parsedRes,
    parsedDataField,
    parsedDataField?.data,
    parsedDataField?.settlements,
    parsedRes?.settlements,
    parsedRes?.history_data,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return { list: candidate, foundArray: true };
    }
  }

  return { list: [], foundArray: false };
}

export function usePaidSettlements({ mode = "transaction" } = {}) {
  const isTransactionMode = mode === "transaction";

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
    service_type: "",
    status: "",
    keyword: "",
  });

  const loadingRef = useRef(false);
  const requestIdRef = useRef(0);
  const isFirstDebounceRef = useRef(true);

  const loadItems = useCallback(
    async (pageNum, filters, isAppend = false) => {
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
        const res = isTransactionMode
          ? await fetchSettledCommissionsBank({
              page: pageNum,
              from: filters.from,
              to: filters.to,
              keyword: filters.keyword,
              service_type: filters.service_type,
              status: filters.status,
            })
          : await fetchSettledCommissionsWallet({
              page: pageNum,
              from: filters.from,
              to: filters.to,
              keyword: filters.keyword,
              service_type: filters.service_type,
            });

        if (currentReqId !== requestIdRef.current) return;

        let parsedRes = res;
        if (typeof parsedRes === "string") {
          try {
            parsedRes = JSON.parse(parsedRes);
          } catch {
            parsedRes = {};
          }
        }

        const { list, foundArray } = extractList(parsedRes);
        const isExplicitFailure =
          !foundArray &&
          (parsedRes?.success === 0 ||
            parsedRes?.success === false ||
            parsedRes?.status === 0 ||
            parsedRes?.status === false);

        if (isExplicitFailure) {
          if (!isAppend) {
            setItems([]);
            setError(parsedRes?.message || "Failed to load paid settlements.");
          }
          setHasMore(false);
          return;
        }

        setItems((prev) => (isAppend ? [...prev, ...list] : list));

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

        if (remainingNum !== null && !Number.isNaN(remainingNum)) {
          setHasMore(remainingNum > 0);
        } else if (totalPages) {
          setHasMore(pageNum < totalPages);
        } else {
          setHasMore(false);
        }

        setPage(Number(parsedRes?.page) || pageNum);
      } catch (err) {
        if (currentReqId !== requestIdRef.current) return;
        console.error(`usePaidSettlements (${mode}) load error:`, err);
        if (!isAppend) {
          setError(err?.data?.message || err?.message || "Failed to load paid settlements.");
        }
      } finally {
        if (currentReqId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
          loadingRef.current = false;
        }
      }
    },
    [isTransactionMode, mode]
  );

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

  useEffect(() => {
    loadItems(1, appliedFilters, false);
  }, [appliedFilters, loadItems]);

  const setDateRange = useCallback(({ from = "", to = "" }) => {
    setAppliedFilters((prev) => ({
      ...prev,
      from,
      to,
    }));
  }, []);

  const applyFilters = useCallback(
    ({ from = "", to = "", service_type = "all", status = "all" }) => {
      setAppliedFilters((prev) => ({
        ...prev,
        from,
        to,
        service_type: service_type === "all" ? "" : service_type,
        status: isTransactionMode && status !== "all" ? status : "",
      }));
    },
    [isTransactionMode]
  );

  const resetFilters = useCallback(() => {
    setKeyword("");
    setAppliedFilters({
      from: "",
      to: "",
      service_type: "",
      status: "",
      keyword: "",
    });
  }, []);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore || loadingRef.current) return;
    loadItems(page + 1, appliedFilters, true);
  }, [loading, loadingMore, hasMore, page, appliedFilters, loadItems]);

  const refresh = useCallback(() => {
    loadItems(1, appliedFilters, false);
  }, [appliedFilters, loadItems]);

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
    setDateRange,
    applyFilters,
    resetFilters,
    loadMore,
    refresh,
  };
}
