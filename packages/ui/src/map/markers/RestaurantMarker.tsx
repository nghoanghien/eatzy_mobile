import React from "react";
import { View, Text } from "react-native";
import Mapbox from "../mapboxModule";
import { Store } from "../../icons";

export interface RestaurantMarkerProps {
  coordinate: [number, number]; // [longitude, latitude]
  title?: string;
  subtitle?: string;
}

export const RestaurantMarker: React.FC<RestaurantMarkerProps> = ({
  coordinate,
  title,
  subtitle,
}) => {
  if (!Mapbox) return null;

  return (
    <Mapbox.MarkerView coordinate={coordinate} anchor={{ x: 0.5, y: 1 }}>
      <View className="items-center">
        {title && (
          <View className="mb-1.5 px-2.5 py-1 bg-dark-card/95 border border-amber-500/40 rounded-xl shadow-lg flex-row items-center gap-1">
            <Text className="text-amber-400 font-extrabold text-[11px]" numberOfLines={1}>
              {title}
            </Text>
          </View>
        )}
        <View className="w-10 h-10 rounded-full bg-amber-500 items-center justify-center border-2 border-white shadow-xl shadow-amber-500/50">
          <Store size={20} color="#FFFFFF" strokeWidth={2.5} />
        </View>
        {/* Pin triangle indicator */}
        <View className="w-0 h-0 border-l-4 border-r-4 border-t-6 border-l-transparent border-r-transparent border-t-amber-500 -mt-0.5" />
      </View>
    </Mapbox.MarkerView>
  );
};

export default RestaurantMarker;
