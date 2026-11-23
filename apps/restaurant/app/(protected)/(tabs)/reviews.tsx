import React from "react";
import { BrandedPage } from "@/features/layout/BrandedPage";
import { ReviewsPage } from "@/features/reviews/ReviewsPage";

export default function ReviewsRoute() {
  return (
    <BrandedPage>
      <ReviewsPage />
    </BrandedPage>
  );
}
