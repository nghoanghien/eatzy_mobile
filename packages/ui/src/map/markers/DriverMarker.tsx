import React, { useEffect, useRef, useState } from "react";
import { View, Text } from "react-native";
import Mapbox from "../mapboxModule";
import { Bike } from "../../icons";
import { calculateBearing, interpolatePosition, type LngLat } from "../utils/mapUtils";

export interface DriverMarkerProps {
  coordinate: [number, number]; // [longitude, latitude]
  bearing?: number;
  title?: string;
  subtitle?: string;
  animationDurationMs?: number;
}

export const DriverMarker: React.FC<DriverMarkerProps> = ({
  coordinate,
  bearing: explicitBearing,
  title = "Tài xế Eatzy",
  subtitle,
  animationDurationMs = 1200,
}) => {
  if (!Mapbox) return null;

  // Current animated position
  const [animatedCoord, setAnimatedCoord] = useState<LngLat>(coordinate);
  const [heading, setHeading] = useState<number>(explicitBearing ?? 0);

  const prevCoordRef = useRef<LngLat>(coordinate);
  const targetCoordRef = useRef<LngLat>(coordinate);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const prev = prevCoordRef.current;
    const next = coordinate;

    // Check if position actually shifted
    if (prev[0] === next[0] && prev[1] === next[1]) {
      return;
    }

    targetCoordRef.current = next;

    // Determine heading rotation
    if (typeof explicitBearing === "number") {
      setHeading(explicitBearing);
    } else {
      const computedHeading = calculateBearing(prev, next);
      if (!Number.isNaN(computedHeading)) {
        setHeading(computedHeading);
      }
    }

    // Smooth linear interpolation animation over animationDurationMs
    const startTime = Date.now();
    const duration = animationDurationMs;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(1, elapsed / duration);

      const current = interpolatePosition(prev, next, progress);
      setAnimatedCoord(current);

      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        prevCoordRef.current = next;
      }
    };

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [coordinate, explicitBearing, animationDurationMs]);

  return (
    <Mapbox.MarkerView coordinate={animatedCoord} anchor={{ x: 0.5, y: 0.5 }}>
      <View className="items-center">
        {title && (
          <View className="mb-1 px-2.5 py-0.5 bg-dark-card/95 border border-lime-500/50 rounded-xl shadow-lg flex-row items-center gap-1">
            <View className="w-1.5 h-1.5 rounded-full bg-lime-400" />
            <Text className="text-lime-400 font-extrabold text-[10px]" numberOfLines={1}>
              {title}
            </Text>
          </View>
        )}

        <View className="relative items-center justify-center">
          {/* Pulsing ring */}
          <View className="absolute w-12 h-12 rounded-full bg-lime-500/20 border border-lime-500/30" />

          {/* Motorbike icon wrapper with heading rotation */}
          <View
            style={{ transform: [{ rotate: `${heading}deg` }] }}
            className="w-10 h-10 rounded-full bg-lime-500 items-center justify-center border-2 border-white shadow-xl shadow-lime-500/60"
          >
            <Bike size={20} color="#0B0C0E" strokeWidth={2.8} />
          </View>
        </View>
      </View>
    </Mapbox.MarkerView>
  );
};

export default DriverMarker;
