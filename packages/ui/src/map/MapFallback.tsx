import React from "react";
import { View, Text } from "react-native";
import { Compass, Navigation, ShieldAlert, Sparkles } from "../icons";

export interface MapFallbackProps {
  reason?: "missing_token" | "expo_go" | "mock_mode" | "native_unavailable" | "manual";
  message?: string;
  currentSpeed?: number;
  batteryLevel?: number;
  distanceMeters?: number;
  durationSeconds?: number;
  children?: React.ReactNode;
}

export const MapFallback: React.FC<MapFallbackProps> = ({
  reason = "expo_go",
  message,
  currentSpeed = 34,
  batteryLevel = 92,
  distanceMeters,
  durationSeconds,
  children,
}) => {
  const reasonText = (() => {
    if (message) return message;
    switch (reason) {
      case "missing_token":
        return "Chưa cấu hình Mapbox Access Token. Đang hiển thị bản đồ mô phỏng.";
      case "mock_mode":
        return "Chế độ Mock Mode đang bật. Đang mô phỏng lộ trình giao hàng.";
      case "expo_go":
      case "native_unavailable":
      default:
        return "Môi trường Expo Go chưa hỗ trợ native Mapbox SDK. Đang hiển thị mô phỏng GPS.";
    }
  })();

  const formatDistance = (m?: number) => {
    if (!m) return null;
    return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`;
  };

  const formatDuration = (s?: number) => {
    if (!s) return null;
    const mins = Math.round(s / 60);
    return mins > 0 ? `${mins} phút` : "< 1 phút";
  };

  return (
    <View className="flex-1 bg-dark-bg border border-dark-border rounded-2xl overflow-hidden relative justify-between p-4 min-h-[320px]">
      {/* Background grid lines simulating digital GIS navigation grid */}
      <View className="absolute inset-0 opacity-20 pointer-events-none">
        <View className="w-full h-full border-b border-t border-dashed border-lime-500/30" />
        <View className="absolute inset-0 flex-row justify-around">
          <View className="w-[1px] h-full bg-lime-500/10" />
          <View className="w-[1px] h-full bg-lime-500/10" />
          <View className="w-[1px] h-full bg-lime-500/10" />
        </View>
      </View>

      {/* Top HUD bar */}
      <View className="flex-row justify-between items-center z-10 gap-2">
        <View className="bg-dark-card/90 px-3 py-1.5 rounded-full border border-lime-500/40 flex-row items-center gap-1.5 shadow-md">
          <View className="w-2 h-2 rounded-full bg-lime-400 animate-pulse" />
          <Text className="text-white text-xs font-semibold">GPS Giả lập (HCMC)</Text>
        </View>

        <View className="bg-dark-card/90 px-3 py-1.5 rounded-full border border-dark-border flex-row items-center gap-1.5">
          <Text className="text-xs text-gray-300">🔋 {batteryLevel}%</Text>
        </View>
      </View>

      {/* Center Simulated Radar / Compass */}
      <View className="items-center justify-center z-10 my-auto py-6">
        <View className="relative items-center justify-center">
          {/* Outer radar pulse rings */}
          <View className="w-32 h-32 rounded-full border border-lime-500/20 bg-lime-500/5 items-center justify-center">
            <View className="w-24 h-24 rounded-full border border-lime-500/30 bg-lime-500/10 items-center justify-center">
              <View className="w-14 h-14 rounded-full bg-lime-500/20 border-2 border-lime-400 items-center justify-center shadow-lg shadow-lime-500/40">
                <Compass size={28} color="#A3E635" />
              </View>
            </View>
          </View>
        </View>

        <View className="mt-3 bg-black/60 px-3 py-1 rounded-full border border-dark-border flex-row items-center gap-1.5">
          <Sparkles size={12} color="#A3E635" />
          <Text className="text-lime-400 font-medium text-[11px]">Mô phỏng định vị thời gian thực</Text>
        </View>
      </View>

      {/* Distance & Duration badge if available */}
      {(distanceMeters || durationSeconds) && (
        <View className="z-10 mb-2 bg-dark-card/95 border border-primary/40 rounded-xl p-2.5 flex-row justify-around items-center">
          <View className="items-center">
            <Text className="text-[10px] text-gray-400">Khoảng cách dự kiến</Text>
            <Text className="text-white font-bold text-xs">{formatDistance(distanceMeters)}</Text>
          </View>
          <View className="w-[1px] h-6 bg-dark-border" />
          <View className="items-center">
            <Text className="text-[10px] text-gray-400">Thời gian ước tính</Text>
            <Text className="text-lime-400 font-bold text-xs">{formatDuration(durationSeconds)}</Text>
          </View>
        </View>
      )}

      {/* Children overlay slot (if caller places custom markers or controls) */}
      {children}

      {/* Bottom telemetry card & fallback notice */}
      <View className="z-10 gap-2">
        <View className="flex-row justify-between items-center bg-dark-card/90 px-3 py-2 rounded-xl border border-dark-border">
          <View className="flex-row items-center gap-1.5">
            <Navigation size={14} color="#A3E635" />
            <Text className="text-gray-300 text-xs font-medium">Vận tốc mô phỏng</Text>
          </View>
          <Text className="text-lime-400 font-extrabold text-sm">{currentSpeed} km/h</Text>
        </View>

        <View className="flex-row items-center gap-2 bg-amber-500/10 border border-amber-500/30 rounded-xl px-2.5 py-1.5">
          <ShieldAlert size={14} color="#F59E0B" />
          <Text className="text-amber-300 text-[10px] flex-1" numberOfLines={2}>
            {reasonText}
          </Text>
        </View>
      </View>
    </View>
  );
};

export default MapFallback;
