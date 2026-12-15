import React from "react";
import { useRouter } from "expo-router";
import type { OrderResponse } from "@repo/types";
import { DriverCard, MobileCarousel, RestaurantCard, TwoColumns, useIsTablet } from "@repo/app-ui";

interface OrderPlacesProps {
  order: OrderResponse;
  /** Called before leaving for the restaurant page, so the sheet around the cards can close. */
  onLeave: () => void;
}

/** Who cooked the order and who brings it. */
export function OrderPlaces({ order: { restaurant, driver }, onLeave }: OrderPlacesProps) {
  const router = useRouter();
  const Cards = useIsTablet() ? SideBySide : MobileCarousel;
  return (
    <Cards>
      <RestaurantCard
        restaurant={restaurant}
        noRating="4.9"
        onPress={() => {
          onLeave();
          router.push(`/restaurants/${restaurant.slug || restaurant.id}`);
        }}
      />
      <DriverCard driver={driver} noRating={{ rating: "5.0", reviews: "0" }} />
    </Cards>
  );
}

const SideBySide = ({ children }: { children: React.ReactNode }) => <TwoColumns gap={16}>{children}</TwoColumns>;
