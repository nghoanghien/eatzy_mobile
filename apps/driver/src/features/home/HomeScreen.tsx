import React, { useMemo } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { OrderTrackingMap } from "@repo/app-ui/order-map";
import type { LngLat } from "@repo/ui";
import { HEADER_HEIGHT } from "@/features/navigation/DriverHeader";
import { useDriverPosition } from "@/features/online/driverPosition";
import { STAGES, stageOf } from "@/features/orders/driverOrder";
import { useLiveOrders } from "@/features/orders/useLiveOrders";
import { useHomeStore } from "./homeStore";

/** Two numbers rather than a list: the map moves only when one of them changes. */
const usePoint = (lng?: number | null, lat?: number | null) =>
  useMemo<LngLat | null>(() => (lng && lat ? [lng, lat] : null), [lng, lat]);

/** The map behind everything. What floats over it is `HomeOverlay`: glass must not be part of what it blurs. */
export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { active } = useLiveOrders();
  const place = useDriverPosition((s) => s.place);
  const recenterKey = useHomeStore((s) => s.recenterKey);

  const driver = usePoint(place?.longitude, place?.latitude);
  const store = usePoint(active?.restaurant?.longitude, active?.restaurant?.latitude);
  const customer = usePoint(active?.deliveryLongitude, active?.deliveryLatitude);
  const hasOrder = !!active;
  const padding = useMemo(
    () => ({
      top: insets.top + HEADER_HEIGHT + 70,
      bottom: hasOrder ? 420 : 280,
      left: 60,
      right: 60,
    }),
    [insets.top, hasOrder],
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
        drawnCaption="Sample map"
      />
    </View>
  );
}
