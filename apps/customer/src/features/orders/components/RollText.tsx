import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, View, type StyleProp, type TextStyle } from "react-native";

const OUT = { duration: 160, easing: Easing.bezier(0.4, 0, 1, 1), useNativeDriver: true };
const IN = { stiffness: 420, damping: 32, useNativeDriver: true };

interface RollTextProps {
  text: string;
  /** Height of a line: the letters come from right below it. */
  height: number;
  className?: string;
  style?: StyleProp<TextStyle>;
  /** Before the letters come in for the first time. */
  delay?: number;
}

/** Words whose letters roll over one after the other when they change, like those of an old departure board. */
export function RollText({ text, height, className, style, delay = 0 }: RollTextProps) {
  const [shown, setShown] = useState(text);
  const letters = useMemo(() => Array.from(shown, (char) => ({ char, y: new Animated.Value(1) })), [shown]);
  const isFirst = useRef(true);

  useEffect(() => {
    const entrance = Animated.stagger(
      25,
      letters.map(({ y }) => Animated.spring(y, { ...IN, toValue: 0 })),
    );
    const timer = setTimeout(() => entrance.start(), isFirst.current ? delay : 0);
    isFirst.current = false;
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `delay` is for the first time only
  }, [letters]);

  useEffect(() => {
    if (text === shown) return;
    const exit = Animated.parallel(letters.map(({ y }) => Animated.timing(y, { ...OUT, toValue: -1 })));
    exit.start(({ finished }) => finished && setShown(text));
    return () => exit.stop();
  }, [text, shown, letters]);

  return (
    <View className="flex-row overflow-hidden" style={{ height }} accessible accessibilityLabel={text}>
      {letters.map(({ char, y }, i) => (
        <Animated.Text
          key={`${shown}-${i}`}
          className={className}
          style={[
            style,
            {
              lineHeight: height,
              opacity: y.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
              transform: [{ translateY: y.interpolate({ inputRange: [-1, 1], outputRange: [-height, height] }) }],
            },
          ]}
        >
          {char === " " ? "\u00A0" : char}
        </Animated.Text>
      ))}
    </View>
  );
}
