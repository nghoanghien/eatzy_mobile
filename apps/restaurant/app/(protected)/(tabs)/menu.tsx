import React from "react";
import { BrandedPage } from "@/features/layout/BrandedPage";
import { MenuPage } from "@/features/menu/MenuPage";

export default function MenuRoute() {
  return (
    <BrandedPage>
      <MenuPage />
    </BrandedPage>
  );
}
