import React, { useEffect, useRef } from "react";
import { View, Animated, StyleSheet, Easing } from "react-native";
import { Loader2 } from "../icons";
import { useOverlayClosing } from "../overlay/Overlay";

export interface LoadingSpinnerProps {
  size?: number;
  color?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 32,
  color = "#84CC16",
}) => {
  const spinValue = useRef(new Animated.Value(0)).current;
  // In a sheet that is only kept ready nobody sees it, but the whole screen would be drawn again on every frame
  const isUnseen = useOverlayClosing();

  useEffect(() => {
    if (isUnseen) return;
    const loop = Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [spinValue, isUnseen]);

  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={styles.container}>
      <Animated.View style={{ transform: [{ rotate: spin }] }}>
        <Loader2 size={size} color={color} strokeWidth={2.5} />
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
});
