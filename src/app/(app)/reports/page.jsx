"use client";

import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/ui/Toast";

export default function ReportsPage() {
  const router = useRouter();
  const { t } = useTranslation("reports");
  const toast = useToast((t) => t.show);

  const GROUPS = [
    {
      title: t("main.transactionsHeader"),
      rows: [
        { label: t("main.transactionsHeader"), sub: t("main.transactionsSub"), href: "/reports/transactions", c: "var(--primary)", s: "var(--primary-soft)" },
        { label: t("main.disputesTitle"), sub: t("main.disputesSub"), href: "/reports/disputes", c: "var(--orange)", s: "var(--orange-soft)" },
      ],
    },
    {
      title: t("main.accountHeader"),
      rows: [
        { label: t("main.ledgerTitle"), sub: t("main.ledgerSub"), href: "/reports/ledger", c: "var(--primary)", s: "var(--primary-soft)" },
        { label: t("main.depositsTitle"), sub: t("main.depositsSub"), href: "/reports/deposits", c: "var(--teal)", s: "var(--teal-soft)" },
        { label: t("main.manualDepositsTitle"), sub: t("main.manualDepositsSub"), href: "/reports/manual-deposits", c: "var(--orange)", s: "var(--orange-soft)" },
        { label: t("main.refundReportTitle"), sub: t("main.refundReportSub"), href: "/reports/refund-report", c: "var(--violet)", s: "var(--violet-soft)" },
      ],
    },
  ];

  return (
    <div className="flex flex-col gap-4 p-4">
      {GROUPS.map((g) => (
        <section key={g.title} className="rounded-2xl border border-border bg-surface p-2">
          <div className="px-2 py-2 text-[11px] lg:text-[13px] md:text-[13px] font-bold uppercase tracking-wider text-text-3">{g.title}</div>
          {g.rows.map((r) => (
            <button
              key={r.label}
              onClick={() => (r.href ? router.push(r.href) : toast(`${r.label} — coming next`))}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left active:bg-page"
            >
              <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl" style={{ background: r.s }}>
                <svg viewBox="0 0 24 24" className="h-4 w-4" style={{ fill: r.c }}>
                  <rect x="6.5" y="1.5" width="11" height="21" rx="2.8" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] lg:text-[14px] md:text-[14px] font-semibold">{r.label}</span>
                <span className="block text-[11px] lg:text-[12px] md:text-[12px] text-text-3">{r.sub}</span>
              </span>
              <svg viewBox="0 0 24 24" className="h-4 w-4 flex-none fill-text-3">
                <path d="M8.5 4.5 16 12l-7.5 7.5-1.8-1.8L12.4 12 6.7 6.3Z" />
              </svg>
            </button>
          ))}
        </section>
      ))}
    </div>
  );
}
