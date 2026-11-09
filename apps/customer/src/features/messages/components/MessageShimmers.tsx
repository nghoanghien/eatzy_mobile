import React from "react";
import { StyleSheet, View } from "react-native";
import { MotiView } from "@repo/ui";
import { ShimmerBox } from "@/components/shimmer";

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
