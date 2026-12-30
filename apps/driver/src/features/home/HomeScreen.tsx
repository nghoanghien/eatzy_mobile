import React, { useMemo } from "react";
import { View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RAIL_SPACE, useIsTablet } from "@repo/app-ui";
import { OrderTrackingMap } from "@repo/app-ui/order-map";
import type { LngLat } from "@repo/ui";
import { HEADER_HEIGHT } from "@/features/navigation/DriverHeader";
import { useDriverPosition } from "@/features/online/driverPosition";
import { PANEL_WIDTH } from "@/features/orders/OrderPanel";
import { STAGES, stageOf } from "@/features/orders/driverOrder";
import { useLiveOrders } from "@/features/orders/useLiveOrders";
import { home, useHomeStore } from "./homeStore";

/** Two numbers rather than a list: the map moves only when one of them changes. */
const usePoint = (lng?: number | null, lat?: number | null) =>
  useMemo<LngLat | null>(() => (lng && lat ? [lng, lat] : null), [lng, lat]);

/** The map behind everything. What floats over it is `HomeOverlay`: glass must not be part of what it blurs. */
export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const { width, height } = useWindowDimensions();
  // Upright, the panel leaves too little room beside it: the way is shown above it, as on a phone
  const isBeside = isTablet && width > height;
  const { active } = useLiveOrders();
  const place = useDriverPosition((s) => s.place);
  const recenterKey = useHomeStore((s) => s.recenterKey);

  const driver = usePoint(place?.longitude, place?.latitude);
  const store = usePoint(active?.restaurant?.longitude, active?.restaurant?.latitude);
  const customer = usePoint(active?.deliveryLongitude, active?.deliveryLatitude);
  const hasOrder = !!active;
  // Kept free of what floats over the map: below, or at the left on a tablet that lies on its side
  const padding = useMemo(
    () => ({
      top: insets.top + HEADER_HEIGHT + 70,
      bottom: isTablet && (isBeside || !hasOrder) ? 100 : hasOrder ? 420 : 280,
      left: isTablet && !hasOrder ? RAIL_SPACE + 80 : isBeside ? PANEL_WIDTH + 80 : 60,
      right: isTablet ? 80 : 60,
    }),
    [insets.top, hasOrder, isTablet, isBeside],
  );

  return (
    <View className="flex-1">
      <OrderTrackingMap
        driverLocation={driver}
        restaurantLocation={store}
        customerLocation={customer}
        orderStatus={
          active && STAGES[stageOf(active)].goesTo === "customer" ? "delivering" : "driver_heading_to_restaurant"
        }
        padding={padding}
        recenterKey={recenterKey}
        onWay={home.setWay}
        drawnCaption="Sample map"
      />
    </View>
  );
}
