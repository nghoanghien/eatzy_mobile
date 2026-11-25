import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { LucideIcon } from "@repo/ui";

const TONES = { blue: { back: "#3B82F6", fold: "#1D4ED8" }, red: { back: "#DC2626", fold: "#991B1B" } };

export interface RibbonProps {
  text: string;
  icon: LucideIcon;
  tone: keyof typeof TONES;
}

/** Wrapped around the right edge of a card. */
export function Ribbon({ text, icon: Icon, tone }: RibbonProps) {
  const { back, fold } = TONES[tone];
  return (
    <View pointerEvents="none" className="absolute -right-2 top-[52px] items-end">
      <View
        className="flex-row items-center gap-1.5 rounded-l-2xl border-y border-white/20 py-1 pl-3 pr-4"
        style={[styles.ribbon, { backgroundColor: back }]}
      >
        <Icon size={11} color="#FFFFFF" strokeWidth={3} />
        <Text className="font-anton text-[10px] font-bold uppercase leading-[15px] tracking-wider text-white">
          {text}
        </Text>
      </View>
      <View style={[styles.fold, { borderTopColor: fold }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  ribbon: { boxShadow: "0 4px 8px rgba(0,0,0,0.12)" },
  fold: { width: 0, height: 0, borderTopWidth: 8, borderRightWidth: 8, borderRightColor: "transparent" },
});
