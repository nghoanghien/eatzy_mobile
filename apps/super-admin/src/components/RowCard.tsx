import React, { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MoreVertical, Pressable, type LucideIcon } from "@repo/ui";

interface RowCardProps {
  picture: ReactNode;
  title: string;
  /** One line under the title. */
  subtitle?: string;
  pill?: ReactNode;
  /** Lines with a small icon, each cut off at the edge. */
  facts?: { icon: LucideIcon; text: string }[];
  /** At the bottom: two or three numbers. */
  figures?: { label: string; value: string }[];
  children?: ReactNode;
  onPress: () => void;
  /** Opens what can be done with it. */
  onMore?: () => void;
}

/** One row of a list. The web shows a table; on a phone each row is a card that opens with a tap. */
export function RowCard({
  picture,
  title,
  subtitle,
  pill,
  facts = [],
  figures = [],
  children,
  onPress,
  onMore,
}: RowCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      className="rounded-[32px] bg-white p-4 active:scale-[0.98]"
      style={styles.card}
    >
      <View className="flex-row items-center gap-3">
        {picture}
        <View className="flex-1">
          <Text numberOfLines={1} className="text-base font-bold text-[#1A1A1A]">
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} className="mt-0.5 text-xs font-medium text-gray-400">
              {subtitle}
            </Text>
          ) : null}
        </View>
        {onMore ? (
          <Pressable
            onPress={onMore}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Thao tác với ${title}`}
            className="h-10 w-10 items-center justify-center rounded-2xl bg-gray-50 active:scale-90"
          >
            <MoreVertical size={18} color="#6B7280" />
          </Pressable>
        ) : null}
      </View>
      {pill ? <View className="mt-3 flex-row flex-wrap gap-2">{pill}</View> : null}
      {facts.length > 0 ? (
        <View className="mt-3 gap-1.5">
          {facts.map(({ icon: Icon, text }) => (
            <View key={text} className="flex-row items-center gap-2">
              <Icon size={13} color="#9CA3AF" />
              <Text numberOfLines={1} className="flex-1 text-[13px] font-medium text-gray-500">
                {text}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
      {children}
      {figures.length > 0 ? (
        <View className="mt-3 flex-row rounded-[20px] bg-gray-50 px-4 py-3">
          {figures.map(({ label, value }) => (
            <View key={label} className="flex-1">
              <Text numberOfLines={1} className="text-[11px] font-semibold text-gray-400">
                {label}
              </Text>
              <Text numberOfLines={1} className="font-anton text-[17px] leading-[26px] text-[#1A1A1A]">
                {value}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({ card: { boxShadow: "0 1px 3px rgba(0,0,0,0.04)" } });
