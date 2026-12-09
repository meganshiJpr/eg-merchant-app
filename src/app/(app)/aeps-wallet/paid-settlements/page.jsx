"use client";

import { useState } from "react";
import { SubHeader } from "@/components/ui/SubHeader";
import { PaidSettlementList } from "@/features/aeps-wallet/components/PaidSettlementList";
import { AepsUpcomingSettlementsModal } from "@/features/aeps-wallet/components/AepsUpcomingSettlementsModal";

const TABS = [
  { id: "transaction", label: "Bank" },
  { id: "wallet", label: "Wallet" },
];

export default function PaidSettlementsPage() {
  const [activeTab, setActiveTab] = useState("transaction");
  const [selectedItem, setSelectedItem] = useState(null);

  return (
    <div className="min-h-screen bg-page pb-24 max-w-app md:max-w-2xl lg:max-w-2xl mx-auto text-text-1">
      <SubHeader title="Paid Settlements" backHref="/aeps-wallet" showImg={false} />

      <div className="p-4 space-y-3.5">
        {/* 2-Tab Switcher: Transaction | Wallet */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border bg-surface p-1 shadow-2xs">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl py-2 text-[12.5px] font-bold transition ${
                  isActive
                    ? "bg-primary text-white shadow-2xs"
                    : "text-text-3 hover:text-text-1"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Remount active tab on switch so dedicated API fires on every tab change */}
        <PaidSettlementList
          key={activeTab}
          mode={activeTab}
          onSelectItem={setSelectedItem}
        />
      </div>

      <AepsUpcomingSettlementsModal
        open={Boolean(selectedItem)}
        title="Settlement Transactions"
        subtitle={
          selectedItem?.order_id
            ? `Order ID: ${selectedItem.order_id}`
            : "Transactions linked to this settlement"
        }
        showSummaryBanner={false}
        payoutId={
          activeTab === "transaction"
            ? (selectedItem?.id ?? selectedItem?.payout_id ?? null)
            : null
        }
        ledgerId={
          activeTab === "wallet"
            ? (selectedItem?.id ?? selectedItem?.ledger_id ?? null)
            : null
        }
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
}
