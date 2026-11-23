import React from "react";
import { BrandedPage } from "@/features/layout/BrandedPage";
import { ReportsPage } from "@/features/reports/ReportsPage";

export default function ReportsRoute() {
  return (
    <BrandedPage>
      <ReportsPage />
    </BrandedPage>
  );
}
