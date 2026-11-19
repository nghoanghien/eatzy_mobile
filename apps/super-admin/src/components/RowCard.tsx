import React, { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ShimmerBox } from "@repo/app-ui";
import { MoreVertical, Pressable, type LucideIcon } from "@repo/ui";
import { MICRO } from "./Details";

interface RowCardProps {
  picture: ReactNode;
  /** Small, above the title: the number of the row. */
  eyebrow: string;
  title: string;
  pill?: ReactNode;
  /** Lines with a small icon, each cut off at the edge. */
  facts?: { icon: LucideIcon; text: string }[];
  /** At the bottom right: one or two numbers, the last one in green. */
  figures?: { label: string; value: string }[];
  onPress: () => void;
  /** Opens what can be done with it. */
  onMore?: () => void;
}

/** One row of a list. The web shows a table; on a phone each row is a card that opens with a tap. */
export function RowCard({ picture, eyebrow, title, pill, facts = [], figures = [], onPress, onMore }: RowCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      className="rounded-[36px] border border-gray-50/50 bg-white p-4 active:scale-[0.98]"
      style={cardStyles.card}
    >
      <View className="flex-row items-center gap-3">
        {picture}
        <View className="flex-1">
          <Text numberOfLines={1} className={MICRO}>
            {eyebrow}
          </Text>
          <Text numberOfLines={1} className="mt-0.5 text-base font-extrabold tracking-tight text-[#1A1A1A]">
            {title}
          </Text>
        </View>
        {onMore ? <MoreButton of={title} onPress={onMore} /> : null}
      </View>
      {facts.length > 0 ? (
        <View className="mt-3 gap-2">
          {facts.map((fact) => (
            <Fact key={fact.text} {...fact} />
          ))}
        </View>
      ) : null}
      <View className="mt-3 flex-row items-end justify-between gap-3 border-t border-gray-100/80 pt-3">
        <View className="flex-1 flex-row flex-wrap gap-1.5">{pill}</View>
        {figures.map(({ label, value }, i) => (
          <View key={label} className="items-end">
            <Text numberOfLines={1} className={MICRO}>
              {label}
            </Text>
            <Text
              numberOfLines={1}
              className={`font-anton text-lg font-bold leading-[27px] ${
                i === figures.length - 1 ? "text-lime-600" : "text-[#1A1A1A]"
              }`}
            >
              {value}
            </Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

export function MoreButton({ of, onPress }: { of: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`Thao tác với ${of}`}
      className="h-10 w-10 items-center justify-center rounded-full bg-gray-50 active:scale-90"
    >
      <MoreVertical size={18} color="#6B7280" />
    </Pressable>
  );
}

export function Fact({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <View className="h-6 w-6 items-center justify-center rounded-full bg-lime-50">
        <Icon size={12} color="#84CC16" strokeWidth={2.4} />
      </View>
      <Text numberOfLines={1} className="flex-1 text-[13px] font-semibold text-gray-500">
        {text}
      </Text>
    </View>
  );
}

/** The shape of the card above, while it is loading. */
export function RowCardShimmer() {
  return (
    <View className="rounded-[36px] border border-gray-50/50 bg-white p-4" style={cardStyles.card}>
      <View className="flex-row items-center gap-3">
        <View className="h-11 w-11 rounded-2xl bg-gray-100" />
        <View className="flex-1 gap-2">
          <View className="h-2 w-12 rounded-full bg-gray-100" />
          <ShimmerBox tone="gray100" className="h-4 w-40 rounded-md" />
        </View>
        <View className="h-10 w-10 rounded-full bg-gray-50" />
      </View>
      <View className="mt-3 gap-2">
        {["w-48", "w-36"].map((width) => (
          <View key={width} className="flex-row items-center gap-2">
            <View className="h-6 w-6 rounded-full bg-gray-50" />
            <ShimmerBox tone="gray100" className={`h-3 rounded-md ${width}`} />
          </View>
        ))}
      </View>
      <View className="mt-3 flex-row items-end justify-between border-t border-gray-100/60 pt-3">
        <ShimmerBox tone="gray100" className="h-6 w-20 rounded-full" />
        <View className="items-end gap-2">
          <View className="h-2 w-12 rounded-full bg-gray-50" />
          <ShimmerBox tone="gray100" className="h-6 w-24 rounded-lg" />
        </View>
      </View>
    </View>
  );
}

export const cardStyles = StyleSheet.create({ card: { boxShadow: "0 4px 25px rgba(0,0,0,0.06)" } });
