import React, { useMemo } from "react";
import { Text, View } from "react-native";
import { MapPin, type LngLat } from "@repo/ui";
import { useDriverLocation } from "@/features/socket/hooks/useDriverLocation";
import { OrderTrackingMap, type TrackingOrderStatus } from "./OrderTrackingMap";

type LatLng = { lat: number; lng: number };

interface OrderMapViewProps {
  restaurantLocation?: LatLng;
  deliveryLocation?: LatLng;
  driverLocation?: LatLng;
  restaurantName?: string;
  deliveryAddress?: string;
  orderStatus?: string;
  className?: string;
}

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
  restaurantName = "Nhà hàng",
  deliveryAddress,
  orderStatus,
  className = "flex-1",
}: OrderMapViewProps) {
  // Realtime position (falls back to the REST value until a socket frame arrives)
  const liveDriver = useDriverLocation(driverLocation);

  const restaurant = useMemo<LngLat | null>(
    () => (isValid(restaurantLocation) ? [restaurantLocation.lng, restaurantLocation.lat] : null),
    [restaurantLocation]
  );
  const customer = useMemo<LngLat | null>(
    () => (isValid(deliveryLocation) ? [deliveryLocation.lng, deliveryLocation.lat] : null),
    [deliveryLocation]
  );
  const driver = useMemo<LngLat | null>(
    () => (isValid(liveDriver) ? [liveDriver.lng, liveDriver.lat] : null),
    [liveDriver]
  );

  if (!restaurant || !customer) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 gap-2">
        <MapPin size={28} color="#9CA3AF" />
        <Text className="text-xs font-medium text-gray-400">Chưa có tọa độ để hiển thị bản đồ</Text>
      </View>
    );
  }

  return (
    <OrderTrackingMap
      className={className}
      restaurantLocation={restaurant}
      restaurantName={restaurantName}
      customerLocation={customer}
      customerAddress={deliveryAddress}
      driverLocation={driver}
      orderStatus={toTrackingStatus(orderStatus)}
    />
  );
}
