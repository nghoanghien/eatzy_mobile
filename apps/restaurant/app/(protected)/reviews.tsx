import React from "react";
import { Star } from "@repo/ui";
import { RestaurantPlaceholderScreen } from "../../src/features/navigation";

export default function RestaurantReviewsRoute() {
  return (
    <RestaurantPlaceholderScreen
      title="Đánh giá & Phản hồi"
      subtitle="Ý kiến khách hàng & điểm sao"
      description="Theo dõi đánh giá chất lượng món ăn, tốc độ đóng gói và phản hồi trực tiếp cho thực khách."
      icon={<Star size={28} color="#84CC16" />}
    />
  );
}
