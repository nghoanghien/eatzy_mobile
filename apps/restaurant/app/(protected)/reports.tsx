import React from "react";
import { BarChart3 } from "@repo/ui";
import { RestaurantPlaceholderScreen } from "../../src/features/navigation";

export default function RestaurantReportsRoute() {
  return (
    <RestaurantPlaceholderScreen
      title="Báo cáo Doanh thu"
      subtitle="Biểu đồ tài chính & món bán chạy"
      description="Thống kê doanh thu theo tuần, tháng, phân tích top món ăn được yêu thích nhất và tỷ lệ hoàn tất đơn."
      icon={<BarChart3 size={28} color="#84CC16" />}
    />
  );
}
