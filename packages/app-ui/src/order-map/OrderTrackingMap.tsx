import React, { useEffect, useMemo } from "react";
import { EatzyMapView, RouteLine, type CameraPadding, type LngLat } from "@repo/ui";
import { MAPBOX_CONFIG } from "@repo/config";
import { useDirectionsRoute } from "@repo/hooks";
import { MapPlaceholder } from "./MapPlaceholder";
import { DeliverySpot, DriverSpot, StoreSpot } from "./OrderMapPins";

export type TrackingOrderStatus = "preparing" | "driver_heading_to_restaurant" | "delivering" | "delivered";

export interface OrderTrackingMapProps {
  /** All positions are [longitude, latitude]. */
  driverLocation?: LngLat | null;
  /** Without an order there is only the driver on the map. */
  restaurantLocation?: LngLat | null;
  customerLocation?: LngLat | null;
  orderStatus?: TrackingOrderStatus;
  /** Room for what floats over the map. Keep it the same object. */
  padding?: Required<CameraPadding>;
  /** Moves the camera back each time that it changes. */
  recenterKey?: number;
  /** What a drawn map is called. */
  drawnCaption?: string;
  /** Told what is left of the leg being driven, each time that the way is found again. Keep it the same function. */
  onWay?: (left: { meters: number; seconds: number } | null) => void;
}

/** Leaves room for the status card above and the order panel below. */
const PADDING = { top: 270, bottom: 280, left: 60, right: 60 };

/** Street map of an order: the leg being driven in dark blue, the other one in light blue (web `OrderMapView`). */
export const OrderTrackingMap: React.FC<OrderTrackingMapProps> = ({
  driverLocation,
  restaurantLocation,
  customerLocation,
  orderStatus = "delivering",
  padding = PADDING,
  recenterKey,
  drawnCaption,
  onWay,
}) => {
  const isPickingUp = orderStatus === "driver_heading_to_restaurant" && Boolean(driverLocation);
  const isDelivering = orderStatus === "delivering" && Boolean(driverLocation);

  const pickup = useDirectionsRoute(driverLocation ?? null, restaurantLocation ?? null, { enabled: isPickingUp });
  const delivery = useDirectionsRoute(
    isDelivering ? driverLocation! : (restaurantLocation ?? null),
    customerLocation ?? null,
    {
      enabled: orderStatus !== "delivered",
    },
  );

  const pickupLine = isPickingUp ? (pickup.route?.coordinates ?? []) : [];
  const deliveryLine = orderStatus === "delivered" ? [] : (delivery.route?.coordinates ?? []);

  const leg = isPickingUp ? pickup.route : isDelivering ? delivery.route : null;
  const { distanceMeters: meters, durationSeconds: seconds } = leg ?? {};
  useEffect(() => {
    onWay?.(meters !== undefined && seconds !== undefined ? { meters, seconds } : null);
  }, [meters, seconds, onWay]);

  const fitPoints = useMemo<LngLat[]>(
    () => [restaurantLocation, customerLocation, driverLocation].filter((point): point is LngLat => !!point),
    [restaurantLocation, customerLocation, driverLocation],
  );

  return (
    <EatzyMapView
      className="flex-1"
      styleURL={MAPBOX_CONFIG.STYLES.STREETS}
      fitCoordinates={fitPoints}
      cameraPadding={padding}
      recenterKey={recenterKey}
      showRecenterButton={false}
      fallback={
        <MapPlaceholder
          restaurant={restaurantLocation}
          customer={customerLocation}
          driver={driverLocation}
          padding={padding}
          caption={drawnCaption}
        />
      }
    >
      {deliveryLine.length > 1 && (
        <RouteLine
          id="order-delivery"
          coordinates={deliveryLine}
          color={isPickingUp ? "#BAE6FD" : "#2563EB"}
          width={6}
        />
      )}
      {pickupLine.length > 1 && <RouteLine id="order-pickup" coordinates={pickupLine} color="#2563EB" width={6} />}

      {customerLocation && <DeliverySpot at={customerLocation} />}
      {restaurantLocation && <StoreSpot at={restaurantLocation} />}
      {driverLocation && <DriverSpot at={driverLocation} />}
    </EatzyMapView>
  );
};
