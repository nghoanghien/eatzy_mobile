import React from "react";
import { View, Text } from "react-native";

export const DriverMapSimulation: React.FC<{
  currentSpeed?: number;
  batteryLevel?: number;
}> = ({ currentSpeed = 32, batteryLevel = 88 }) => {
  return (
    <View className="mx-4 my-2 h-48 bg-dark-surface border border-dark-border rounded-3xl overflow-hidden relative justify-between p-4">
      {/* Background grid lines simulating navigation map */}
      <View className="absolute inset-0 opacity-15">
        <View className="w-full h-full border-b border-t border-dashed border-gray-400" />
      </View>

      <View className="flex-row justify-between items-center z-10">
        <View className="bg-black/60 px-3 py-1 rounded-full border border-dark-border flex-row items-center gap-1.5">
          <Text className="text-lime-400 text-xs">🛰️</Text>
          <Text className="text-white text-xs font-semibold">GPS Độ chính xác cao</Text>
        </View>
        <View className="bg-black/60 px-3 py-1 rounded-full border border-dark-border">
          <Text className="text-gray-300 text-xs">🔋 {batteryLevel}%</Text>
        </View>
      </View>

      <View className="items-center justify-center z-10">
        <View className="w-14 h-14 rounded-full bg-lime-500/20 border-2 border-lime-400 items-center justify-center">
          <Text className="text-2xl">🧭</Text>
        </View>
      </View>

      <View className="flex-row justify-between items-center z-10 bg-dark-card/90 px-3 py-2 rounded-2xl border border-dark-border">
        <Text className="text-gray-300 text-xs font-medium">Tốc độ hiện tại</Text>
        <Text className="text-lime-400 font-extrabold text-sm">{currentSpeed} km/h</Text>
      </View>
    </View>
  );
};

export default DriverMapSimulation;
