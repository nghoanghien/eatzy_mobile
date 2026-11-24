import React from "react";
import { StyleSheet, View } from "react-native";
import { MotiView } from "@repo/ui";
import { Scrim } from "../ui/Scrim";
import { ShimmerBox, ShimmerEnter } from "../ui/ShimmerBox";

/** Grey conversation rows shown while the chat list loads. */
export function MessageItemShimmer({ itemCount = 6 }: { itemCount?: number }) {
  return (
    <View className="px-1 pt-1">
      {Array.from({ length: itemCount }, (_, i) => (
        <MotiView
          key={i}
          from={{ opacity: 0, translateY: 15, scale: 0.98 }}
          animate={{ opacity: 1, translateY: 0, scale: 1 }}
          transition={{ type: "spring", damping: 18, stiffness: 120, delay: i * 50 }}
        >
          <View className="flex-row items-center gap-3 px-3 py-1">
            <ShimmerBox className="w-12 h-12 rounded-full my-3" />
            <View className="flex-1 py-4 gap-2.5">
              <View className="flex-row items-center justify-between">
                <ShimmerBox className="h-4 w-32 rounded" />
                <ShimmerBox tone="gray100" className="h-3 w-12 rounded" />
              </View>
              <ShimmerBox tone="gray100" className="h-3.5 w-3/4 rounded" />
            </View>
          </View>
          {i < itemCount - 1 && <View className="mx-4 h-px bg-gray-200/80" />}
        </MotiView>
      ))}
    </View>
  );
}

/** Orders above the conversations. */
export function RecentOrderCardShimmer({ count = 3 }: { count?: number }) {
  return (
    <View className="flex-row gap-3">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} className="w-[130px]">
          <View
            className="absolute inset-0 bg-[#F9FAFB] rounded-t-[32px] rounded-b-[24px]"
            style={{ boxShadow: "0 0 12px rgba(0,0,0,0.08)" }}
          />
          <ShimmerEnter index={i}>
            <View
              className="overflow-hidden rounded-[32px] bg-gray-100"
              style={{
                aspectRatio: 4 / 5,
                boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)",
              }}
            >
              <ShimmerBox className="absolute inset-0" />
              <View className="absolute top-3 right-3 w-7 h-7 rounded-xl bg-black/10 border border-white/10" />
              <View pointerEvents="none" className="absolute inset-x-0 bottom-0 h-2/3">
                <Scrim to="t" from="rgba(0,0,0,0.6)" end="rgba(0,0,0,0)" />
              </View>
              <View className="flex-1 p-3 justify-end gap-1.5">
                <ShimmerBox tone="white40" className="h-4 w-4/5 rounded-md" />
                <ShimmerBox tone="white20" className="h-2 w-3/5 rounded-full" />
                <ShimmerBox tone="white40" className="mt-1 h-5 w-14 rounded-lg" />
              </View>
            </View>
          </ShimmerEnter>
          <View className="pt-2 pb-1.5 px-3 flex-row items-center gap-1.5">
            <View className="w-4 h-4 rounded-full bg-gray-200/80" />
            <View className="h-2 w-14 bg-gray-200/60 rounded-full" />
          </View>
        </View>
      ))}
    </View>
  );
}

const BUBBLES = [
  { isMe: false, width: "75%", height: 48 },
  { isMe: true, width: "60%", height: 48 },
  { isMe: false, width: "85%", height: 64 },
  { isMe: false, width: "40%", height: 48 },
  { isMe: true, width: "70%", height: 48 },
  { isMe: false, width: "65%", height: 48 },
  { isMe: true, width: "45%", height: 48 },
] as const;

/** Empty bubbles popping in one after the other while a chat loads. */
export function MessageDetailShimmer() {
  return (
    <>
      {BUBBLES.map((b, i) => (
        <MotiView
          key={i}
          from={{ opacity: 0, scale: 0.3, translateY: 10 }}
          animate={{ opacity: 1, scale: 1, translateY: 0 }}
          transition={{ type: "spring", stiffness: 250, damping: 25, delay: i * 70 }}
          style={[
            { width: b.width, height: b.height, transformOrigin: b.isMe ? "bottom right" : "bottom left" },
            b.isMe ? styles.mine : styles.theirs,
          ]}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  mine: {
    alignSelf: "flex-end",
    marginBottom: 24,
    borderRadius: 24,
    borderBottomRightRadius: 8,
    backgroundColor: "#C4E6AC",
    boxShadow: "0 0 24px rgba(0,0,0,0.12)",
  },
  theirs: {
    alignSelf: "flex-start",
    marginBottom: 24,
    borderRadius: 24,
    borderBottomLeftRadius: 8,
    backgroundColor: "#FBFCFC",
    borderWidth: 2,
    borderColor: "#fff",
    boxShadow: "0 0 20px rgba(0,0,0,0.12)",
  },
});
