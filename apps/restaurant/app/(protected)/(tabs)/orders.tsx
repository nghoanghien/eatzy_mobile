import React from "react";
import { BrandedPage } from "@/features/layout/BrandedPage";
import { OrdersScreen } from "@/features/orders/OrdersScreen";

export default function OrdersPage() {
  return (
    <BrandedPage>
      <OrdersScreen />
    </BrandedPage>
  );
}
