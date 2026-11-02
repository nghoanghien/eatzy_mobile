import React from "react";
import { UtensilsCrossed } from "@repo/ui";
import { RestaurantPlaceholderScreen } from "../../src/features/navigation";

export default function RestaurantMenuRoute() {
  return (
    <RestaurantPlaceholderScreen
      title="Quản lý Thực đơn"
      subtitle="Danh sách món ăn & biến thể"
      description="Hệ thống tạo món, cập nhật giá, bật/tắt món tạm ngưng và điều chỉnh danh mục món ăn trực tiếp."
      icon={<UtensilsCrossed size={28} color="#84CC16" />}
    />
  );
}
