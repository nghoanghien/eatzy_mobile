import React, { useMemo } from "react";
import { View, Text } from "react-native";
import {
  EatzyMapView,
  DriverMarker,
  RestaurantMarker,
  CustomerMarker,
  RouteLine,
  type LngLat,
} from "@repo/ui";
import { useUserLocation, useDirectionsRoute } from "@repo/hooks";
import { Navigation, Clock } from "@repo/ui";
import type { DriverOrderOffer, OrderStep } from "../../orders";

export interface DriverMapProps {
  activeOrder?: DriverOrderOffer | null;
  currentStep?: OrderStep;
}

// Coordinates in Ho Chi Minh City matching demo orders
const RESTAURANT_COORDS: LngLat = [106.6992, 10.7785]; // 128 Pasteur, Bến Nghé, Quận 1
const CUSTOMER_COORDS: LngLat = [106.7218, 10.7925]; // Vinhomes Central Park, Bình Thạnh

export const DriverMap: React.FC<DriverMapProps> = ({
  activeOrder,
  currentStep = "to_restaurant",
}) => {
  const { location } = useUserLocation();
  const driverCoords: LngLat = useMemo(
    () => [location.longitude, location.latitude],
    [location.longitude, location.latitude]
  );

  // Determine current route target based on active delivery step
  const { origin, destination, targetLabel } = useMemo(() => {
    if (!activeOrder) {
      return {
        origin: driverCoords,
        destination: null,
        targetLabel: null,
      };
    }

    if (currentStep === "to_restaurant") {
      return {
        origin: driverCoords,
        destination: RESTAURANT_COORDS,
        targetLabel: `Đến quán: ${activeOrder.restaurantName}`,
      };
    }

    if (currentStep === "picking_up") {
      return {
        origin: RESTAURANT_COORDS,
        destination: CUSTOMER_COORDS,
        targetLabel: `Lộ trình giao: ${activeOrder.customerName}`,
      };
    }

    // currentStep === "delivering"
    return {
      origin: driverCoords,
      destination: CUSTOMER_COORDS,
      targetLabel: `Giao cho: ${activeOrder.customerName}`,
    };
  }, [activeOrder, currentStep, driverCoords]);

  // Query Directions API for real road polyline
  const { route, distanceFormatted, durationFormatted } = useDirectionsRoute(
    origin,
    destination,
    { enabled: Boolean(activeOrder && destination) }
  );

  // Determine points to fit in camera view
  const fitPoints: LngLat[] = useMemo(() => {
    if (!activeOrder || !destination) {
      return [driverCoords];
    }
    // If route has polyline coordinates, fit to key endpoints
    return [driverCoords, destination];
  }, [activeOrder, destination, driverCoords]);

  return (
    <View className="mx-4 my-2 h-72 rounded-3xl overflow-hidden border border-dark-border relative shadow-2xl bg-dark-surface">
      <EatzyMapView
        fitCoordinates={fitPoints}
        cameraPadding={{ top: 50, bottom: 60, left: 35, right: 35 }}
        fallbackProps={{
          distanceMeters: route?.distanceMeters,
          durationSeconds: route?.durationSeconds,
          currentSpeed: 38,
        }}
      >
        {/* Driver Marker with smooth movement interpolation */}
        <DriverMarker
          coordinate={driverCoords}
          title="Vị trí của bạn"
        />

        {/* When delivering active order, show restaurant and customer markers */}
        {activeOrder && (
          <>
            <RestaurantMarker
              coordinate={RESTAURANT_COORDS}
              title={activeOrder.restaurantName}
            />
            <CustomerMarker
              coordinate={CUSTOMER_COORDS}
              title={activeOrder.customerName}
            />
            {route?.coordinates && route.coordinates.length > 1 && (
              <RouteLine
                coordinates={route.coordinates}
                color="#06C167"
                width={5}
              />
            )}
          </>
        )}
      </EatzyMapView>

      {/* Floating Route Info HUD Card */}
      {activeOrder && targetLabel && (
        <View className="absolute top-3 left-3 right-3 bg-dark-card/95 border border-lime-500/40 rounded-2xl p-2.5 shadow-xl flex-row items-center justify-between pointer-events-none">
          <View className="flex-1 mr-2">
            <Text className="text-lime-400 font-extrabold text-xs" numberOfLines={1}>
              {targetLabel}
            </Text>
            <View className="flex-row items-center gap-2 mt-0.5">
              <View className="flex-row items-center gap-1">
                <Navigation size={11} color="#9CA3AF" />
                <Text className="text-gray-300 text-[11px] font-semibold">
                  {distanceFormatted || `${activeOrder.distanceKm} km`}
                </Text>
              </View>
              <Text className="text-gray-500 text-[10px]">•</Text>
              <View className="flex-row items-center gap-1">
                <Clock size={11} color="#9CA3AF" />
                <Text className="text-gray-300 text-[11px] font-semibold">
                  {durationFormatted || "~12 phút"}
                </Text>
              </View>
            </View>
          </View>

          <View className="bg-lime-500/20 px-2.5 py-1 rounded-xl border border-lime-500/50">
            <Text className="text-lime-400 text-[10px] font-black uppercase">
              {currentStep === "delivering" ? "Đang giao" : "Lấy món"}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

export default DriverMap;
