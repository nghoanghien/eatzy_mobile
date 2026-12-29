import React from "react";
import { Easing, Text, View } from "react-native";
import { MotiView, ChevronDown, Pressable } from "@repo/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoopView, useIsTablet } from "@repo/app-ui";

const EASE_IN_OUT = Easing.bezier(0.42, 0, 0.58, 1);

/** From the bottom edge of the menu bar to a little above it. */
const ABOVE_MENU = 94;

interface Props {
  onPress: () => void;
}

function FloatingScrollTrigger({ onPress }: Props) {
  const insets = useSafeAreaInsets();
  // Nothing at the bottom of a tablet to stay clear of
  const place = useIsTablet()
    ? { bottom: insets.bottom + 28, right: 28 }
    : { bottom: Math.max(insets.bottom, 8) + ABOVE_MENU, right: 12 };
  return (
    <MotiView
      from={{ opacity: 0, translateY: 50 }}
      animate={{ opacity: 1, translateY: 0 }}
      className="absolute z-40"
      style={place}
    >
      <Pressable onPress={onPress} className="flex-row items-center gap-2 active:scale-95">
        <LoopView from={{ translateY: 0 }} to={{ translateY: -10 }} duration={1500} easing={EASE_IN_OUT} reverse>
          <View className="bg-white/10 border border-white/20 px-3 py-1.5 rounded-xl">
            <Text className="text-white text-xs font-medium">Scroll down to see nearby restaurants!</Text>
          </View>
        </LoopView>
        <LoopView from={{ translateY: 0 }} to={{ translateY: 5 }} duration={1000} easing={EASE_IN_OUT} reverse>
          <View className="w-10 h-10 bg-white rounded-full items-center justify-center shadow-lg">
            <ChevronDown size={20} color="#000" />
          </View>
        </LoopView>
      </Pressable>
    </MotiView>
  );
}

export default React.memo(FloatingScrollTrigger);
