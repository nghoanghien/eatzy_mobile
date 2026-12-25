import React from "react";
import { Text, View, type LayoutChangeEvent } from "react-native";
import { ArrowLeft, Pressable } from "@repo/ui";
import { useIsTablet } from "@repo/app-ui";

interface PageTitleProps {
  title: string;
  subtitle: string;
  /** Not on a page of the bottom bar. */
  onBack?: () => void;
  onLayout?: (e: LayoutChangeEvent) => void;
}

/** Top of the Current orders, Favorites, History and Review pages. */
export function PageTitle({ title, subtitle, onBack, onLayout }: PageTitleProps) {
  const isTablet = useIsTablet();
  return (
    <View className={`flex-row items-center gap-4 ${isTablet ? "px-6 pt-1" : "px-3 pt-3"}`} onLayout={onLayout}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityLabel="Back"
          className={`rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90 ${
            isTablet ? "w-12 h-12" : "w-10 h-10"
          }`}
          style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
        >
          <ArrowLeft size={20} color="#374151" />
        </Pressable>
      ) : null}
      <View className="flex-1">
        <Text
          className="font-bold text-[#1A1A1A] font-anton uppercase"
          style={
            isTablet
              ? { fontSize: 56, lineHeight: 72, letterSpacing: -0.56 }
              : { fontSize: 32, lineHeight: 36, letterSpacing: -0.3 }
          }
        >
          {title}
        </Text>
        <Text className={`font-medium text-gray-500 ${isTablet ? "text-base" : "mt-1 text-sm"}`}>{subtitle}</Text>
      </View>
    </View>
  );
}
