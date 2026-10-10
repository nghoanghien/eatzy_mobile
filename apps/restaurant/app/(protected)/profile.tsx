import React from "react";
import { User } from "@repo/ui";
import { RestaurantPlaceholderScreen } from "../../src/features/navigation";

export default function RestaurantProfileRoute() {
  return (
    <RestaurantPlaceholderScreen
      title="Tài khoản Quán ăn"
      subtitle="Thông tin chủ quán & bảo mật"
      description="Xem thông tin tài khoản đăng nhập, đổi mật khẩu, phân quyền nhân viên bếp và cài đặt bảo mật."
      icon={<User size={28} color="#84CC16" />}
    />
  );
}
