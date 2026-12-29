import React, { useMemo } from "react";
import { Text, View } from "react-native";
import { OrderTrackingMap, type TrackingOrderStatus } from "@repo/app-ui/order-map";
import { MapPin, type LngLat } from "@repo/ui";
import { useDriverLocation } from "@/features/socket/hooks/useDriverLocation";

type LatLng = { lat: number; lng: number };

interface OrderMapViewProps {
  restaurantLocation?: LatLng;
  deliveryLocation?: LatLng;
  driverLocation?: LatLng;
  orderStatus?: string;
  /** Nothing floats over the map: it is in a card of its own. */
  isBare?: boolean;
}

const BARE_PADDING = { top: 88, bottom: 56, left: 56, right: 56 };

const isValid = (p?: LatLng): p is LatLng => !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng);

/** Backend order status → map lifecycle step. */
function toTrackingStatus(status?: string): TrackingOrderStatus {
  switch (status) {
    case "DRIVER_ASSIGNED":
    case "READY":
      return "driver_heading_to_restaurant";
    case "PICKED_UP":
    case "ARRIVED":
      return "delivering";
    case "DELIVERED":
      return "delivered";
    default:
      return "preparing";
  }
}

/**
 * Live order map: restaurant → driver → customer with realtime driver position.
 * Adapter between the REST/socket order DTOs ({lat,lng}) and the shared `OrderTrackingMap` ([lng,lat]).
 */
export default function OrderMapView({
  restaurantLocation,
  deliveryLocation,
  driverLocation,
  orderStatus,
  isBare = false,
}: OrderMapViewProps) {
  // Realtime position (falls back to the REST value until a socket frame arrives)
  const liveDriver = useDriverLocation(driverLocation);

  const restaurant = useMemo<LngLat | null>(
    () => (isValid(restaurantLocation) ? [restaurantLocation.lng, restaurantLocation.lat] : null),
    [restaurantLocation],
  );
  const customer = useMemo<LngLat | null>(
    () => (isValid(deliveryLocation) ? [deliveryLocation.lng, deliveryLocation.lat] : null),
    [deliveryLocation],
  );
  // Nobody has taken the order yet
  const isPending = orderStatus === "PENDING" || orderStatus === "PLACED";
  const driver = useMemo<LngLat | null>(
    () => (!isPending && isValid(liveDriver) ? [liveDriver.lng, liveDriver.lat] : null),
    [isPending, liveDriver],
  );

  if (!restaurant || !customer) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 gap-2">
        <MapPin size={28} color="#9CA3AF" />
        <Text className="text-xs font-medium text-gray-400">No location to show on the map yet</Text>
      </View>
    );
  }

  return (
    <OrderTrackingMap
      restaurantLocation={restaurant}
      customerLocation={customer}
      driverLocation={driver}
      orderStatus={toTrackingStatus(orderStatus)}
      padding={isBare ? BARE_PADDING : undefined}
    />
  );
}
