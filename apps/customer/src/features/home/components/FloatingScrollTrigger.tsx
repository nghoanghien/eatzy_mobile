import React from "react";
import { Pressable, Text, View } from "react-native";
import { MotiView, ChevronDown } from "@repo/ui";
import { EASE_IN_OUT } from "@/shared/motion";

interface Props {
  onPress: () => void;
}

export default function FloatingScrollTrigger({ onPress }: Props) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 50 }}
      animate={{ opacity: 1, translateY: 0 }}
      className="absolute bottom-28 right-3 z-40"
    >
      <Pressable onPress={onPress} className="flex-row items-center gap-2 active:scale-95">
        <MotiView
          from={{ translateY: 0 }}
          animate={{ translateY: -10 }}
          transition={{ type: "timing", duration: 1500, easing: EASE_IN_OUT, loop: true, repeatReverse: true }}
          className="bg-white/10 border border-white/20 px-3 py-1.5 rounded-xl"
        >
          <Text className="text-white text-xs font-medium">Scroll down to see nearby restaurants!</Text>
        </MotiView>
        <MotiView
          from={{ translateY: 0 }}
          animate={{ translateY: 5 }}
          transition={{ type: "timing", duration: 1000, easing: EASE_IN_OUT, loop: true, repeatReverse: true }}
        >
          <View className="w-10 h-10 bg-white rounded-full items-center justify-center shadow-lg">
            <ChevronDown size={20} color="#000" />
          </View>
        </MotiView>
      </Pressable>
    </MotiView>
  );
}
