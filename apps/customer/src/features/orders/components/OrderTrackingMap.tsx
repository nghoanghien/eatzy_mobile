import React, { useMemo } from "react";
import { View, Text } from "react-native";
import {
  EatzyMapView,
  DriverMarker,
  RestaurantMarker,
  CustomerMarker,
  UserMarker,
  RouteLine,
  type LngLat,
} from "@repo/ui";
import { useDirectionsRoute } from "@repo/hooks";
import { Bike, Navigation, Clock, CheckCircle2 } from "@repo/ui";

export type TrackingOrderStatus =
  | "preparing"
  | "driver_heading_to_restaurant"
  | "delivering"
  | "delivered";

export interface OrderTrackingMapProps {
  /**
   * Current driver location [longitude, latitude]
   */
  driverLocation?: LngLat | null;
  /**
   * Driver vehicle bearing / heading in degrees (0 - 360)
   */
  driverBearing?: number;
  /**
   * Driver's name
   */
  driverName?: string;
  /**
   * Restaurant coordinate [longitude, latitude]
   */
  restaurantLocation: LngLat;
  /**
   * Restaurant name
   */
  restaurantName: string;
  /**
   * Customer delivery destination coordinate [longitude, latitude]
   */
  customerLocation: LngLat;
  /**
   * Customer delivery address
   */
  customerAddress?: string;
  /**
   * Custom pre-computed route polyline coordinates
   */
  routeCoordinates?: LngLat[];
  /**
   * Current order delivery lifecycle step
   */
  orderStatus?: TrackingOrderStatus;
  /**
   * Tailwind class names for container
   */
  className?: string;
}

export const OrderTrackingMap: React.FC<OrderTrackingMapProps> = ({
  driverLocation,
  driverBearing,
  driverName = "Tài xế Eatzy",
  restaurantLocation,
  restaurantName,
  customerLocation,
  customerAddress,
  routeCoordinates: explicitRoute,
  orderStatus = "delivering",
  className,
}) => {
  // Determine origin and destination for route calculation
  const { origin, destination, statusLabel } = useMemo(() => {
    if (orderStatus === "driver_heading_to_restaurant") {
      return {
        origin: driverLocation || restaurantLocation,
        destination: restaurantLocation,
        statusLabel: "Tài xế đang đến quán lấy món",
      };
    }

    if (orderStatus === "delivering") {
      return {
        origin: driverLocation || restaurantLocation,
        destination: customerLocation,
        statusLabel: "Tài xế đang giao món đến bạn",
      };
    }

    if (orderStatus === "delivered") {
      return {
        origin: null,
        destination: null,
        statusLabel: "Đơn hàng đã được giao thành công",
      };
    }

    // Default / preparing
    return {
      origin: restaurantLocation,
      destination: customerLocation,
      statusLabel: "Quán đang chuẩn bị món ăn",
    };
  }, [driverLocation, restaurantLocation, customerLocation, orderStatus]);

  // Query Directions route if not explicitly provided
  const { route, distanceFormatted, durationFormatted } = useDirectionsRoute(
    origin,
    destination,
    { enabled: !explicitRoute && Boolean(origin && destination) }
  );

  const activePolyline = explicitRoute || route?.coordinates || [];

  // Determine points to fit in map camera
  const fitPoints: LngLat[] = useMemo(() => {
    const points: LngLat[] = [restaurantLocation, customerLocation];
    if (driverLocation) {
      points.push(driverLocation);
    }
    return points;
  }, [restaurantLocation, customerLocation, driverLocation]);

  return (
    <View className={`h-80 rounded-3xl overflow-hidden border border-dark-border relative shadow-2xl bg-dark-surface ${className || "mx-4 my-2"}`}>
      <EatzyMapView
        fitCoordinates={fitPoints}
        cameraPadding={{ top: 60, bottom: 60, left: 40, right: 40 }}
        fallbackProps={{
          distanceMeters: route?.distanceMeters,
          durationSeconds: route?.durationSeconds,
          currentSpeed: 32,
        }}
      >
        {/* Customer current GPS position marker if permission granted */}
        <UserMarker />

        {/* Restaurant Marker */}
        <RestaurantMarker
          coordinate={restaurantLocation}
          title={restaurantName}
        />

        {/* Customer Destination Marker */}
        <CustomerMarker
          coordinate={customerLocation}
          title={customerAddress || "Điểm giao của bạn"}
        />

        {/* Moving Driver Marker */}
        {driverLocation && (
          <DriverMarker
            coordinate={driverLocation}
            bearing={driverBearing}
            title={driverName}
          />
        )}

        {/* Real Route Polyline */}
        {activePolyline.length > 1 && (
          <RouteLine
            coordinates={activePolyline}
            color="#06C167"
            width={5}
          />
        )}
      </EatzyMapView>

      {/* Floating Order Status HUD */}
      <View className="absolute top-3 left-3 right-3 bg-dark-card/95 border border-primary/40 rounded-2xl p-3 shadow-2xl flex-row items-center justify-between pointer-events-none">
        <View className="flex-1 mr-3">
          <View className="flex-row items-center gap-1.5">
            {orderStatus === "delivered" ? (
              <CheckCircle2 size={14} color="#06C167" />
            ) : (
              <Bike size={14} color="#06C167" />
            )}
            <Text className="text-white font-bold text-xs" numberOfLines={1}>
              {statusLabel}
            </Text>
          </View>

          {(distanceFormatted || durationFormatted) && (
            <View className="flex-row items-center gap-2 mt-1">
              {distanceFormatted && (
                <View className="flex-row items-center gap-1">
                  <Navigation size={10} color="#9CA3AF" />
                  <Text className="text-gray-300 text-[11px] font-medium">
                    {distanceFormatted}
                  </Text>
                </View>
              )}
              {distanceFormatted && durationFormatted && (
                <Text className="text-gray-600 text-[10px]">•</Text>
              )}
              {durationFormatted && (
                <View className="flex-row items-center gap-1">
                  <Clock size={10} color="#9CA3AF" />
                  <Text className="text-lime-400 text-[11px] font-bold">
                    {durationFormatted}
                  </Text>
                </View>
              )}
            </View>
          )}
        </View>

        <View className="bg-primary/20 px-2.5 py-1 rounded-xl border border-primary/40">
          <Text className="text-primary text-[10px] font-black uppercase">
            {orderStatus === "delivered"
              ? "Hoàn tất"
              : orderStatus === "delivering"
              ? "Đang giao"
              : "Đang xử lý"}
          </Text>
        </View>
      </View>
    </View>
  );
};

export default OrderTrackingMap;
