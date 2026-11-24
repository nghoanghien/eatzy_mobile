import React from "react";
import { BrandedPage } from "@/features/layout/BrandedPage";
import { StorePage } from "@/features/store/StorePage";

export default function StoreRoute() {
  return (
    <BrandedPage>
      <StorePage />
    </BrandedPage>
  );
}
