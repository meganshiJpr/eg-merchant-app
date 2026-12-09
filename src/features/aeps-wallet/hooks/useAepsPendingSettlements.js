"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { fetchAepsPendingSettlements } from "@/features/aeps-wallet/api";

function extractSettlementsList(parsedRes) {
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
    parsedDataField?.pending_settlements,
    parsedRes?.settlements,
    parsedRes?.pending_settlements,
    parsedRes?.list,
    parsedRes?.history_data,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return { list: candidate, foundArray: true };
    }
  }

  return { list: [], foundArray: false };
}

export function useAepsPendingSettlements({
  open = false,
  payoutId = null,
  ledgerId = null,
  status = null,
  refreshTrigger = 0,
} = {}) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);

  const loadingRef = useRef(false);
  const requestIdRef = useRef(0);

  const loadSettlements = useCallback(
    async (pageNum, isAppend = false) => {
      if (isAppend && loadingRef.current) return;

      const currentReqId = ++requestIdRef.current;
      loadingRef.current = true;

      if (isAppend) {
        setLoadingMore(true);
      } else {
        setItems([]);
        setLoading(true);
        setError(null);
      }

      try {
        const res = await fetchAepsPendingSettlements({
          page: pageNum,
          payout_id: payoutId,
          ledger_id: ledgerId,
          status,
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

      const { list, foundArray } = extractSettlementsList(parsedRes);

      const isExplicitFailure =
        !foundArray &&
        (parsedRes?.success === 0 ||
          parsedRes?.success === false ||
          parsedRes?.status === 0 ||
          parsedRes?.status === false);

      if (isExplicitFailure) {
        if (!isAppend) {
          setItems([]);
          setError(parsedRes?.message || "Failed to load upcoming settlements.");
        }
        setHasMore(false);
        return;
      }

      if (isAppend) {
        setItems((prev) => [...prev, ...list]);
      } else {
        setItems(list);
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
      console.error("useAepsPendingSettlements load error:", err);
      if (!isAppend) {
        setError(err?.data?.message || err?.message || "Failed to load upcoming settlements.");
      }
      } finally {
        if (currentReqId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
          loadingRef.current = false;
        }
      }
    },
    [payoutId, ledgerId, status]
  );

  useEffect(() => {
    if (!open) {
      requestIdRef.current += 1;
      loadingRef.current = false;
      setItems([]);
      setLoading(false);
      setLoadingMore(false);
      return;
    }

    loadSettlements(1, false);
  }, [open, payoutId, ledgerId, status, refreshTrigger, loadSettlements]);

  const loadMore = useCallback(() => {
    if (!open || loading || loadingMore || !hasMore || loadingRef.current) return;
    loadSettlements(page + 1, true);
  }, [open, loading, loadingMore, hasMore, page, loadSettlements]);

  const refresh = useCallback(() => {
    if (!open) return;
    loadSettlements(1, false);
  }, [open, loadSettlements]);

  return {
    items,
    loading,
    loadingMore,
    error,
    hasMore,
    loadMore,
    refresh,
  };
}
