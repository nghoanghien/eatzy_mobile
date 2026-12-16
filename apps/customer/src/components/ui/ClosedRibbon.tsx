import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MotiView, Store } from "@repo/ui";

const FOLD = 8;

interface ClosedRibbonProps {
  side: "left" | "right";
  top: number;
  isLarge?: boolean;
}

/** Red "Closed" ribbon that wraps around the side of a card, with the dark fold where it goes behind it. */
export function ClosedRibbon({ side, top, isLarge = false }: ClosedRibbonProps) {
  const isLeft = side === "left";
  return (
    <MotiView
      from={{ translateX: isLeft ? -25 : 20, opacity: 0 }}
      animate={{ translateX: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 200, damping: 20, delay: isLeft ? 0 : 100 }}
      pointerEvents="none"
      className="absolute z-20"
      style={[{ top }, isLeft ? { left: -FOLD } : { right: -FOLD }]}
    >
      <View
        className={`flex-row items-center gap-2 bg-red-600 border-y ${isLarge ? "py-2.5 pl-5 pr-7" : "pl-4 pr-5 py-2"} ${
          isLeft ? "rounded-r-2xl border-r border-white/20" : "rounded-l-2xl border-l border-white/30"
        }`}
        style={{
          boxShadow: isLeft
            ? "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)"
            : "0 8px 16px rgba(0,0,0,0.3)",
        }}
      >
        <Store size={isLarge ? 18 : 14} color="#fff" strokeWidth={3} />
        <Text
          className={`font-black font-anton uppercase text-white ${isLeft ? "text-[12px] tracking-widest" : isLarge ? "text-[14px]" : "text-[11px]"}`}
          style={isLeft ? undefined : { letterSpacing: 1.1 }}
        >
          Closed
        </Text>
      </View>
      <View style={[styles.fold, isLeft ? styles.foldLeft : styles.foldRight]} />
    </MotiView>
  );
}

const styles = StyleSheet.create({
  fold: {
    position: "absolute",
    bottom: -FOLD,
    width: 0,
    height: 0,
    borderTopWidth: FOLD,
    borderTopColor: "#7F1D1D",
  },
  foldLeft: { left: 0, borderLeftWidth: FOLD, borderLeftColor: "transparent" },
  foldRight: { right: 0, borderRightWidth: FOLD, borderRightColor: "transparent" },
});
