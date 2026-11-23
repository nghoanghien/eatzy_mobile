import React from "react";
import { BrandedPage } from "@/features/layout/BrandedPage";
import { HistoryPage } from "@/features/history/HistoryPage";

export default function HistoryRoute() {
  return (
    <BrandedPage>
      <HistoryPage />
    </BrandedPage>
  );
}
