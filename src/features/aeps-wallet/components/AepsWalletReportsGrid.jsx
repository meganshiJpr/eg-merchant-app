"use client";

import { useRouter } from "next/navigation";

export function AepsWalletReportsGrid({ onSelectCategory }) {
  const router = useRouter();

 const REPORT_ITEMS = [
  {
    id: "balance-enquiry",
    title: "Balance Enquiry",
    subtitle: "Check Balance",
    route: "/aeps-wallet/reports?type=balance_enquiry",
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6 stroke-primary fill-none" strokeWidth="2">
        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </svg>
    ),
  },
  {
    id: "mini-statement",
    title: "Mini Statement",
    subtitle: "Account History",
    route: "/aeps-wallet/reports?type=mini_statement",
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6 stroke-primary fill-none" strokeWidth="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
        <line x1="10" y1="9" x2="8" y2="9" />
      </svg>
    ),
  },
  {
    id: "cash-withdrawal",
    title: "Cash Withdrawal",
    subtitle: "Withdrawal",
    route: "/aeps-wallet/reports?type=cash_withdrawal",
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6 stroke-primary fill-none" strokeWidth="2">
        <path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11M20 10v11M8 14v4M12 14v4M16 14v4" />
      </svg>
    ),
  },
  {
    id: "cash-deposit",
    title: "Cash Deposit",
    subtitle: "Deposit",
    route: "/aeps-wallet/reports?type=cash_deposit",
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6 stroke-primary fill-none" strokeWidth="2">
        <path d="M12 2v14m-5-5 5 5 5-5M4 20h16" />
      </svg>
    ),
  },
  {
    id: "upi-cash-withdrawal",
    title: "UPI Cash Withdrawal",
    subtitle: "upicash",
    route: "/aeps-wallet/reports?type=upi_cash_withdrawal",
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6 stroke-primary fill-none" strokeWidth="2">
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="M7 15h.01M17 15h.01M12 9v6" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    ),
  },
    {
    id: "paid-settlements",
    title: "Paid Settlements",
    subtitle: "Settlements",
    route: "/aeps-wallet/paid-settlements",
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6 stroke-primary fill-none" strokeWidth="2">
        <rect x="3" y="4" width="18" height="16" rx="3" />
        <path d="M7 15h.01M17 15h.01M12 9v6" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    ),
  },
];

  const handleClick = (item) => {
    if (onSelectCategory) {
      onSelectCategory(item);
    } else {
      router.push(item.route);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-[14px] font-bold text-text-1 tracking-tight">
          AEPS Reports
        </h2>
      </div>

      {/* 5 Services Scrollable Horizontally */}
      <div className="flex items-start gap-1 md:gap-9 overflow-x-auto no-scrollbar py-2 px-1 scroll-smooth">
        {REPORT_ITEMS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleClick(item)}
            className="flex-none w-[74px] group flex flex-col items-center text-center focus:outline-none"
          >
            {/* Elevated circular icon container matching screenshot with #0112fe theme */}
            <div className="w-[50px] h-[50px] rounded-full bg-surface border border-border flex items-center justify-center shadow-[0_6px_18px_rgba(1,18,254,0.08)] group-hover:shadow-[0_8px_20px_rgba(1,18,254,0.15)] group-hover:border-primary/40 group-active:scale-95 transition-all duration-200">
              {item.icon}
            </div>

            {/* Title */}
            <span className="mt-2 text-[11px] font-bold text-text-1 group-hover:text-primary transition w-full h-[28px] flex items-center justify-center text-center leading-[14px] line-clamp-2">
              {item.title}
            </span>
            {/* <span className="text-[9.5px] text-text-3 line-clamp-1 w-full">
              {item.subtitle}
            </span> */}
          </button>
        ))}
      </div>
    </div>
  );
}
