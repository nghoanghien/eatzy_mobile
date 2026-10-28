import React, { useEffect, useRef } from "react";
import { View, Text, Animated } from "react-native";

export const RadarSearching: React.FC = () => {
  const pulse1 = useRef(new Animated.Value(0.2)).current;
  const pulse2 = useRef(new Animated.Value(0.2)).current;

  useEffect(() => {
    const createPulse = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1.4,
            duration: 1800,
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0.2,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );

    const a1 = createPulse(pulse1, 0);
    const a2 = createPulse(pulse2, 900);

    a1.start();
    a2.start();

    return () => {
      a1.stop();
      a2.stop();
    };
  }, [pulse1, pulse2]);

  return (
    <View className="my-6 items-center justify-center h-44 relative">
      <Animated.View
        className="absolute w-36 h-36 rounded-full border border-lime-500/30 bg-lime-500/10"
        style={{
          transform: [{ scale: pulse1 }],
          opacity: pulse1.interpolate({
            inputRange: [0.2, 1.4],
            outputRange: [0.8, 0],
          }),
        }}
      />
      <Animated.View
        className="absolute w-36 h-36 rounded-full border border-lime-500/30 bg-lime-500/10"
        style={{
          transform: [{ scale: pulse2 }],
          opacity: pulse2.interpolate({
            inputRange: [0.2, 1.4],
            outputRange: [0.8, 0],
          }),
        }}
      />

      <View className="w-20 h-20 rounded-full bg-lime-500 items-center justify-center shadow-2xl shadow-lime-500/50">
        <Text className="text-3xl">🛵</Text>
      </View>
      <Text className="text-gray-300 text-xs font-semibold mt-4 tracking-wide">
        Đang quét xung quanh 3km...
      </Text>
    </View>
  );
};

export default RadarSearching;
