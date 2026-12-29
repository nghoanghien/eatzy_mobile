import React, { type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Scrim, useIsTablet } from "@repo/app-ui";
import { ImageWithFallback, KeyboardAwareScreen, MotiView } from "@repo/ui";

/** A white sheet over the pattern, for everything in front of the sign in. On a tablet it is a window. */
export function AuthHero({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  return (
    <View className="flex-1 bg-[#0B0C0E]">
      {/* Only the pattern, as it lies behind the photos */}
      <View className="absolute inset-0">
        <ImageWithFallback placeholderMode="vertical" containerClassName="w-full h-full" />
        <Scrim to="b" from="rgba(0,0,0,0.2)" end="rgba(0,0,0,0)" />
        <Scrim to="t" from="rgba(0,0,0,0.7)" end="rgba(0,0,0,0)" />
      </View>
      <KeyboardAwareScreen safeBottom={false} bottomOffset={96}>
        <View
          className={`flex-1 ${isTablet ? "items-center justify-center" : "justify-end"}`}
          style={{ paddingTop: insets.top + (isTablet ? 24 : 160), paddingBottom: isTablet ? insets.bottom + 24 : 0 }}
        >
          <MotiView
            from={{ translateY: 640 }}
            animate={{ translateY: 0 }}
            transition={{ type: "spring", damping: 30, stiffness: 150 }}
            className={`bg-white px-8 pt-10 ${isTablet ? "rounded-[48px]" : "rounded-t-[48px]"}`}
            style={[styles.sheet, isTablet ? styles.window : { paddingBottom: insets.bottom + 32 }]}
          >
            {children}
          </MotiView>
        </View>
      </KeyboardAwareScreen>
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { boxShadow: "0 -20px 60px rgba(0,0,0,0.15)" },
  window: { width: 480, paddingBottom: 32 },
});
