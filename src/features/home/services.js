export const serviceGroups = [
   {
    title: "Recharges",
    barColor: "var(--primary)",
    items: [
      { key: "mobile", label: "Mobile", color: "var(--primary)", soft: "var(--primary-soft)", href: "/recharge" },
      { key: "dth", label: "DTH", color: "var(--accent)", soft: "var(--accent-soft)", href: "/billers?type=DTH" },
      { key: "subscription", label: "Subscription", color: "var(--primary)", soft: "var(--primary-soft)", href: "/billers?type=Subscription" },

    ],
  },
  {
    title: "Bill Payments",
    barColor: "var(--primary)",
    viewAll:true,
    logo:true,
    items: [
      // { key: "mobile", label: "Mobile", color: "var(--primary)", soft: "var(--primary-soft)", href: "/recharge" },
      // { key: "dth", label: "DTH", color: "var(--accent)", soft: "var(--accent-soft)", href: "/billers?type=DTH" },
      { key: "postpaid", label: "Postpaid", color: "var(--primary)", soft: "var(--primary-soft)", href: "/billers?type=Postpaid" },
      { key: "lpg", label: "LPG", color: "var(--accent)", soft: "var(--accent-soft)", href: "/billers?type=Cylinder" },
      { key: "creditcard", label: "Credit Card",  color: "var(--teal)", soft: "var(--teal-soft)", href: "/billers?type=CreditCard" },
      { key: "loanrepayment", label: "Loan Repayment",  color: "var(--orange)", soft: "var(--orange-soft)", href: "/billers?type=LoanEMI" },
      { key: "electricity", label: "Electricity", color: "var(--orange)", soft: "var(--orange-soft)", href: "/billers?type=Electricity" },
      { key: "water", label: "Water", color: "var(--teal)", soft: "var(--teal-soft)", href: "/billers?type=Water" },
      { key: "gas", label: "Gas", color: "var(--violet)", soft: "var(--violet-soft)", href: "/billers?type=Gas" },
      { key: "fastag", label: "FASTag", color: "var(--primary)", soft: "var(--primary-soft)", href: "/billers?type=FASTag" },
      // { key: "subscription", label: "Subscription", color: "var(--primary)", soft: "var(--primary-soft)", href: "/billers?type=Subscription" },
    ],
  },
  {
    title: "Banking Services",
    barColor: "var(--teal)",
    logo:false,
    items: [
      { key: "balanceEnquiry", label: "Balance Enquiry", color: "var(--violet)", soft: "var(--violet-soft)", href:"/aeps?service=balance_inquiry" },
      //  { key: "matm", label: "Micro ATM", color: "var(--teal)", soft: "var(--teal-soft)", href: "/aeps" },
      // { key: "aadhaarpay", label: "Aadhaar Pay", color: "var(--primary)", soft: "var(--primary-soft)", href: "/aeps?service=aadhaar_pay" },
      { key: "ministmt", label: "Mini Statement", color: "var(--orange)", soft: "var(--orange-soft)", href: "/aeps?service=mini_statement" },
      { key: "cashdep", label: "Cash Deposit", color: "var(--accent)", soft: "var(--accent-soft)", href: "/aeps?service=cash_deposit" },
      { key: "cashWithdrawal", label: "Cash Withdrawal", color: "var(--orange)", soft: "var(--orange-soft)", href: "/aeps?service=cash_withdrawal"},
      { key: "aepswallet", label: "AEPS Wallet", color: "var(--teal)", soft: "var(--teal-soft)", href: "/aeps-wallet" },
      { key: "upicashwithdrawal", label: "UPI Cash Withdrawal", color: "var(--violet)", soft: "var(--violet-soft)", href: "/aeps?service=upicashwithdrawal" },
    ],
  },
  {
    title: "Business Tools",
    logo:false,
    barColor: "var(--accent)",
    items: [
      { key: "khaata", label: "Khaata Book", color: "var(--accent)", soft: "var(--accent-soft)", href: "/khaata" },
      { key: "qr", label: "My QR Code", color: "var(--primary)", soft: "var(--primary-soft)",href:"/qrcode" },
      { key: "reports", label: "Reports", color: "var(--teal)", soft: "var(--teal-soft)", href: "/reports" },
      { key: "discount", label: "Discount Chart", color: "var(--orange)", soft: "var(--orange-soft)", href: "/discount" },
    ],
  },
  {
    title: "More Services",
    logo:false,
    barColor: "var(--violet)",
    items: [
      { key: "insurance", label: "Insurance", color: "var(--teal)", soft: "var(--teal-soft)" },
      { key: "pan", label: "PAN Card", color: "var(--orange)", soft: "var(--orange-soft)" },
      { key: "travel", label: "Bus Booking", color: "var(--violet)", soft: "var(--violet-soft)" },
    ],
  },
];
