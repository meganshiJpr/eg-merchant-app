"use client";

import { useState, useEffect, useCallback } from "react";
import { SubHeader } from "@/components/ui/SubHeader";
import { fetchAepsWalletBalance } from "@/features/aeps-wallet/api";
import { AepsWalletBalanceCard } from "@/features/aeps-wallet/components/AepsWalletBalanceCard";
import { AepsWalletReportsGrid } from "@/features/aeps-wallet/components/AepsWalletReportsGrid";
import { AepsRecentTransactions } from "@/features/aeps-wallet/components/AepsRecentTransactions";
import { AepsTransactionDetailModal } from "@/features/aeps-wallet/components/AepsTransactionDetailModal";
import { AepsUpcomingSettlementsModal } from "@/features/aeps-wallet/components/AepsUpcomingSettlementsModal";
import {
  AepsAddFundModal,
  AepsWithdrawFundModal,
} from "@/features/aeps-wallet/components/AepsFundActionModals";

export default function AepsWalletPage() {
  const [walletData, setWalletData] = useState({
    totalBalance: 0,
    settlementBalance: 0,
    blockSettlements: 0,
    blockAmount: 0,
  });
  const [balanceLoading, setBalanceLoading] = useState(true);
  const [balanceError, setBalanceError] = useState("");
  const [ledgerRefreshKey, setLedgerRefreshKey] = useState(0);

  const loadWalletBalance = useCallback(async () => {
    setBalanceLoading(true);
    setBalanceError("");
    try {
      const res = await fetchAepsWalletBalance();
      const rawData =
        res?.data && typeof res.data === "object" && !Array.isArray(res.data)
          ? res.data
          : res;

      const hasSuccess =
        res?.success === 1 ||
        res?.success === true ||
        res?.status === true ||
        res?.status === 1 ||
        rawData?.balance !== undefined ||
        rawData?.pending_settlements !== undefined;

      if (!hasSuccess && res?.message) {
        setBalanceError(res.message);
        return;
      }

      setWalletData({
        totalBalance: Number(rawData?.balance ?? 0) || 0,
        settlementBalance: Number(rawData?.pending_settlements ?? 0) || 0,
        blockSettlements: Number(rawData?.block_settlements ?? 0) || 0,
        blockAmount: Number(rawData?.block_amount ?? 0) || 0,
      });
    } catch (err) {
      console.error("Error fetching AEPS wallet balance:", err);
      setBalanceError(err?.data?.message || err?.message || "Unable to load wallet balance.");
    } finally {
      setBalanceLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWalletBalance();
  }, [loadWalletBalance, ledgerRefreshKey]);
  
  // Modals state
  const [selectedTx, setSelectedTx] = useState(null);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [addFundOpen, setAddFundOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [settlementSheetMode, setSettlementSheetMode] = useState(null); // null | "pending" | "block"

  const handleSelectTransaction = (tx) => {
    setSelectedTx(tx);
    setDetailModalOpen(true);
  };

  const handleAddFundSuccess = (addedAmount) => {
    setWalletData((prev) => ({
      ...prev,
      totalBalance: prev.totalBalance + addedAmount,
    }));
    setLedgerRefreshKey((k) => k + 1);
  };

  const handleWithdrawSuccess = (withdrawnAmount) => {
    setWalletData((prev) => ({
      ...prev,
      totalBalance: prev.totalBalance - withdrawnAmount,
      settlementBalance: Math.max(0, prev.settlementBalance - withdrawnAmount),
    }));
    setLedgerRefreshKey((k) => k + 1);
  };

  return (
    <div className="min-h-screen bg-page  max-w-app md:max-w-2xl lg:max-w-2xl mx-auto text-text-1">
      {/* Top Header */}
      <SubHeader title="AEPS Wallet" backHref="/home" showImg={false} />

      <main className="p-4 space-y-2">
         {/* Top Total Balance Card  */}
        <AepsWalletBalanceCard
          balance={walletData.totalBalance}
          settlementBalance={walletData.settlementBalance}
          blockSettlements={walletData.blockSettlements}
          blockAmount={walletData.blockAmount}
          loading={balanceLoading}
          error={balanceError}
          onRefresh={loadWalletBalance}
          onUpcomingSettlements={() => setSettlementSheetMode("pending")}
          onBlockedSettlements={() => setSettlementSheetMode("block")}
          onAddFund={() => setAddFundOpen(true)}
          onWithdrawFund={() => setWithdrawOpen(true)}
        />

        {/* AEPS Reports Grid (5 services, horizontally scrollable) */}
        <AepsWalletReportsGrid />

        {/* Recent Transactions List (Live getLedger API with Search & Common ReportFilterSheet) */}
        <AepsRecentTransactions
          onSelectTransaction={handleSelectTransaction}
          viewAllHref="/aeps-wallet/reports"
          refreshTrigger={ledgerRefreshKey}
        />
      </main>

      {/* Transaction Detail Popup Modal */}
      <AepsTransactionDetailModal
        open={detailModalOpen}
        transaction={selectedTx}
        onClose={() => {
          setDetailModalOpen(false);
          setSelectedTx(null);
        }}
      />

      {/* Upcoming / Blocked Settlements Modal */}
      <AepsUpcomingSettlementsModal
        open={Boolean(settlementSheetMode)}
        status={settlementSheetMode === "block" ? "block" : null}
        title={
          settlementSheetMode === "block"
            ? "Blocked Settlements"
            : "Upcoming Settlements"
        }
        subtitle={
          settlementSheetMode === "block"
            ? "Settlements currently on hold"
            : "Funds scheduled for bank clearance"
        }
        bannerLabel={
          settlementSheetMode === "block"
            ? "Total Blocked Settlements"
            : "Total Upcoming Settlements"
        }
        pendingSettlements={
          settlementSheetMode === "block"
            ? walletData.blockSettlements
            : walletData.settlementBalance
        }
        refreshTrigger={ledgerRefreshKey}
        onClose={() => setSettlementSheetMode(null)}
      />

      {/* Add Fund Modal */}
      <AepsAddFundModal
        open={addFundOpen}
        onClose={() => setAddFundOpen(false)}
        onSuccess={handleAddFundSuccess}
      />

      {/* Withdraw Fund (Payout) Modal */}
      <AepsWithdrawFundModal
        open={withdrawOpen}
        settlementBalance={walletData.settlementBalance}
        onClose={() => setWithdrawOpen(false)}
        onSuccess={handleWithdrawSuccess}
      />
    </div>
  );
}
