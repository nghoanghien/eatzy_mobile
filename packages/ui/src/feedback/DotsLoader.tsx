import React, { useEffect, useRef } from "react";
import { View, Animated } from "react-native";

export interface DotsLoaderProps {
  color?: string;
  size?: number;
}

export const DotsLoader: React.FC<DotsLoaderProps> = ({ color = "#84CC16", size = 8 }) => {
  const anim1 = useRef(new Animated.Value(0)).current;
  const anim2 = useRef(new Animated.Value(0)).current;
  const anim3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const createAnim = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: -8,
            duration: 350,
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0,
            duration: 350,
            useNativeDriver: true,
          }),
        ])
      );

    const a1 = createAnim(anim1, 0);
    const a2 = createAnim(anim2, 120);
    const a3 = createAnim(anim3, 240);

    a1.start();
    a2.start();
    a3.start();

    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [anim1, anim2, anim3]);

  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}>
      {[anim1, anim2, anim3].map((anim, idx) => (
        <Animated.View
          key={idx}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            transform: [{ translateY: anim }],
          }}
        />
      ))}
    </View>
  );
};

export default DotsLoader;
