"use client";

import { usePathname } from "next/navigation";
import { Frame } from "./Frame";
import { Header } from "./Header";
import { BottomNav } from "./BottomNav";

export function AppShell({ children }) {
  const pathname = usePathname();
  const isStandalone = pathname === "/qrcode" || pathname === "/aeps" || pathname === "/aeps/receipt" || pathname === "/aeps-wallet" || pathname === "/aeps-wallet/reports" || pathname === "/aeps-wallet/paid-settlements";

  if (isStandalone) {
    return (
      <Frame>
        <main className="flex-1">{children}</main>
      </Frame>
    );
  }

  return (
    <Frame>
      <Header />
      <main className="flex-1 pb-24">{children}</main>
      <BottomNav />
    </Frame>
  );
}
