import React from "react";
import { Store } from "@repo/ui";
import { RestaurantPlaceholderScreen } from "../../src/features/navigation";

export default function RestaurantStoreRoute() {
  return (
    <RestaurantPlaceholderScreen
      title="Thông tin Quán ăn"
      subtitle="Giờ mở cửa & định vị cửa hàng"
      description="Quản lý địa chỉ quán, giờ đóng mở cửa từng ngày trong tuần và hình ảnh banner thương hiệu."
      icon={<Store size={28} color="#84CC16" />}
    />
  );
}
