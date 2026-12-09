"use client";

import { SubHeader } from "@/components/ui/SubHeader";
import { ShopVerificationView } from "@/features/profile/components/shop/ShopVerificationView";

export default function ShopVerificationPage() {
  return (
    <>
      <SubHeader
        title="Shop Verification"
        backHref="/profile/kyc-docs"
        showImg={false}
      />
      <ShopVerificationView />
    </>
  );
}
