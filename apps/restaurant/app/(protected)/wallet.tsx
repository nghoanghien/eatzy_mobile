import React from "react";
import { Wallet } from "@repo/ui";
import { RestaurantPlaceholderScreen } from "../../src/features/navigation";

export default function RestaurantWalletRoute() {
  return (
    <RestaurantPlaceholderScreen
      title="Ví Quán Ăn"
      subtitle="Số dư khả dụng & rút tiền ngân hàng"
      description="Quản lý tiền doanh thu sau chiết khấu, liên kết tài khoản ngân hàng và thực hiện lệnh rút tiền nhanh 24/7."
      icon={<Wallet size={28} color="#84CC16" />}
    />
  );
}
