import React from "react";
import { Text, View } from "react-native";
import { useIsTablet } from "@repo/app-ui";

interface FeedHeadingProps {
  kicker: string;
  title: string;
  /** Under the title. */
  children: React.ReactNode;
}

/** Top of the Recommended and Search pages. */
export function FeedHeading({ kicker, title, children }: FeedHeadingProps) {
  const isTablet = useIsTablet();
  return (
    <>
      <View className="flex-row items-center gap-4 mb-4">
        <View className="w-12 h-1 bg-black" />
        <Text className="text-[10px] font-anton font-bold text-amber-600 uppercase tracking-[4px]">{kicker}</Text>
      </View>
      <Text
        className="font-anton font-bold text-black mb-4 uppercase tracking-tighter"
        style={isTablet ? { fontSize: 84, lineHeight: 94 } : { fontSize: 48, lineHeight: 48 }}
      >
        {title}
      </Text>
      {children}
    </>
  );
}
