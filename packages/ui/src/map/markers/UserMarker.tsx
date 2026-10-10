import React from "react";
import { View } from "react-native";
import Mapbox from "../mapboxModule";
import { useUserLocation } from "@repo/hooks";

export const UserMarker: React.FC = () => {
  const { location, status } = useUserLocation();

  // Strictly only display when location permission has been granted
  if (!Mapbox || status !== "granted") {
    return null;
  }

  const coordinate: [number, number] = [location.longitude, location.latitude];

  return (
    <Mapbox.MarkerView coordinate={coordinate} anchor={{ x: 0.5, y: 0.5 }}>
      <View className="items-center justify-center">
        {/* Pulsing aura */}
        <View className="absolute w-8 h-8 rounded-full bg-blue-500/25 border border-blue-400/40" />
        {/* Central GPS blue dot */}
        <View className="w-4 h-4 rounded-full bg-blue-500 border-2 border-white shadow-md shadow-blue-500/80" />
      </View>
    </Mapbox.MarkerView>
  );
};

export default UserMarker;
