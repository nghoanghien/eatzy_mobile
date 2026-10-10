import React from "react";
import { View, Text } from "react-native";
import Mapbox from "../mapboxModule";
import { MapPin } from "../../icons";

export interface CustomerMarkerProps {
  coordinate: [number, number]; // [longitude, latitude]
  title?: string;
  subtitle?: string;
}

export const CustomerMarker: React.FC<CustomerMarkerProps> = ({
  coordinate,
  title,
  subtitle,
}) => {
  if (!Mapbox) return null;

  return (
    <Mapbox.MarkerView coordinate={coordinate} anchor={{ x: 0.5, y: 1 }}>
      <View className="items-center">
        {title && (
          <View className="mb-1.5 px-2.5 py-1 bg-dark-card/95 border border-red-500/40 rounded-xl shadow-lg flex-row items-center gap-1">
            <Text className="text-red-400 font-extrabold text-[11px]" numberOfLines={1}>
              {title}
            </Text>
          </View>
        )}
        <View className="w-10 h-10 rounded-full bg-red-500 items-center justify-center border-2 border-white shadow-xl shadow-red-500/50">
          <MapPin size={20} color="#FFFFFF" strokeWidth={2.5} />
        </View>
        {/* Pin triangle indicator */}
        <View className="w-0 h-0 border-l-4 border-r-4 border-t-6 border-l-transparent border-r-transparent border-t-red-500 -mt-0.5" />
      </View>
    </Mapbox.MarkerView>
  );
};

export default CustomerMarker;
