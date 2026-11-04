import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { Utensils } from "../icons";
import { Motion } from "../motion";
import { Overlay } from "../overlay/Overlay";

export interface LoadingOverlayProps {
  isLoading: boolean;
  message?: string;
}

/** Full screen loader of the web apps. */
export const LoadingOverlay: React.FC<LoadingOverlayProps> = ({ isLoading, message = "Đang tải..." }) => (
  <Overlay visible={isLoading}>
    <View style={styles.screen}>
      <Motion.View
        from={{ translateY: 12, scale: 0.98 }}
        animate={{ translateY: 0, scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
        className="items-center gap-5 p-8"
      >
        <Ring />
        <Message text={message} />
      </Motion.View>
    </View>
  </Overlay>
);

/** A quarter of the ring */
const ARC = (Math.PI * 38) / 2;

function Ring() {
  const turn = useLoop([{ toValue: 1, duration: 1000, easing: Easing.linear }]);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
  return (
    <View style={styles.ring}>
      <View style={styles.track} />
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate }] }]}>
        {/* Three quarters of a circle, open at the top */}
        <Svg width={80} height={80}>
          <Circle
            cx={40}
            cy={40}
            r={38}
            stroke="#FFFFFF"
            strokeWidth={4}
            fill="none"
            strokeDasharray={[ARC * 3, ARC]}
            transform="rotate(-45 40 40)"
          />
        </Svg>
      </Animated.View>
      <Utensils size={26} color="#FFFFFF" />
    </View>
  );
}

function Message({ text }: { text: string }) {
  const easing = Easing.bezier(0.4, 0, 0.6, 1);
  const pulse = useLoop([
    { toValue: 1, duration: 1000, easing },
    { toValue: 0, duration: 1000, easing },
  ]);
  const opacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 0.5] });
  return (
    <Animated.Text className="text-base text-white/80 font-medium text-center" style={{ opacity }}>
      {text}
    </Animated.Text>
  );
}

/** Runs on the native driver, so it keeps moving while the next screen is being built. */
function useLoop(steps: { toValue: number; duration: number; easing: (value: number) => number }[]) {
  const value = useRef(new Animated.Value(0)).current;
  const firstSteps = useRef(steps).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence(firstSteps.map((step) => Animated.timing(value, { ...step, useNativeDriver: true }))),
    );
    loop.start();
    return () => loop.stop();
  }, [value, firstSteps]);
  return value;
}

const styles = StyleSheet.create({
  // The web darkens and blurs the page; without the blur it takes a darker cover
  screen: { flex: 1, backgroundColor: "rgba(0,0,0,0.78)", alignItems: "center", justifyContent: "center" },
  ring: { width: 80, height: 80, alignItems: "center", justifyContent: "center" },
  track: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: "rgba(255,255,255,0.2)",
  },
});

export default LoadingOverlay;
