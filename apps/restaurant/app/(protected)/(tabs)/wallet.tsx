import React from "react";
import { BrandedPage } from "@/features/layout/BrandedPage";
import { WalletPage } from "@/features/wallet/WalletPage";

export default function WalletRoute() {
  return (
    <BrandedPage>
      <WalletPage />
    </BrandedPage>
  );
}
