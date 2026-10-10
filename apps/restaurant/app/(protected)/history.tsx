import React from "react";
import { History } from "@repo/ui";
import { RestaurantPlaceholderScreen } from "../../src/features/navigation";

export default function RestaurantHistoryRoute() {
  return (
    <RestaurantPlaceholderScreen
      title="Lịch sử Đơn hàng"
      subtitle="Đơn đã giao & doanh thu từng ngày"
      description="Xem lại chi tiết các đơn hàng đã hoàn tất, đơn bị hủy và thống kê lịch sử giao dịch của quán."
      icon={<History size={28} color="#84CC16" />}
    />
  );
}
