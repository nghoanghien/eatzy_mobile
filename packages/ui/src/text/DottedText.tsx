import React from "react";
import { Text, View } from "react-native";

interface DottedTextProps {
  children: React.ReactNode;
  className?: string;
  /** Colour of the dots, such as `border-lime-600`. */
  dotsClassName?: string;
}

/**
 * Text that can be pressed, with dots under it. Android has no dotted `textDecorationStyle` and iOS draws a dotted
 * border only on all four sides, so this shows no more than the upper side of one.
 */
export function DottedText({ children, className, dotsClassName = "border-gray-400" }: DottedTextProps) {
  return (
    <View className="self-center">
      <Text className={className}>{children}</Text>
      {/* A picture of its own: dots are the slowest line there is, and in a list they are drawn with every frame */}
      <View className="h-[1.5px] overflow-hidden" renderToHardwareTextureAndroid>
        <View className={`h-2 border-[1.5px] border-dotted ${dotsClassName}`} />
      </View>
    </View>
  );
}
