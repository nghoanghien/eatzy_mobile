import React, { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { sileo } from "@repo/app-ui";
import { Copy, Pressable, type LucideIcon } from "@repo/ui";

/** White card with a small heading. */
export function Card({ title, aside, children }: { title?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <View className="rounded-[28px] bg-white p-5" style={styles.card}>
      {title ? (
        <View className="mb-4 flex-row items-center justify-between gap-3">
          <Text className="flex-1 text-[15px] font-bold text-[#1A1A1A]">{title}</Text>
          {aside}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export const copy = async (text: string, what: string) => {
  await Clipboard.setStringAsync(text);
  sileo.success({ title: `Đã sao chép ${what}`, description: text });
};

interface InfoRowProps {
  icon?: LucideIcon;
  label: string;
  value?: ReactNode;
  /** A tap copies the value. */
  canCopy?: boolean;
}

/** One fact: its name in small letters above it. */
export function InfoRow({ icon: Icon, label, value, canCopy }: InfoRowProps) {
  const isText = typeof value === "string" || typeof value === "number";
  const text = isText ? String(value) : "";
  const row = (
    <>
      {Icon ? (
        <View className="h-10 w-10 items-center justify-center rounded-2xl bg-gray-50">
          <Icon size={17} color="#6B7280" strokeWidth={2.2} />
        </View>
      ) : null}
      <View className="flex-1">
        <Text className="text-[11px] font-semibold text-gray-400">{label}</Text>
        {isText || !value ? (
          <Text className="mt-0.5 text-[15px] font-semibold text-gray-900">{text || "--"}</Text>
        ) : (
          <View className="mt-1">{value}</View>
        )}
      </View>
      {canCopy && text ? <Copy size={15} color="#9CA3AF" /> : null}
    </>
  );
  const className = "flex-row items-center gap-3 py-2";
  return canCopy && text ? (
    <Pressable
      onPress={() => void copy(text, label.toLowerCase())}
      accessibilityLabel={`Sao chép ${label}`}
      className={`${className} active:opacity-60`}
    >
      {row}
    </Pressable>
  ) : (
    <View className={className}>{row}</View>
  );
}

/** A number with its name, two or three next to each other. */
export function Figure({ label, value, tone = "bg-gray-50" }: { label: string; value: string; tone?: string }) {
  return (
    <View className={`flex-1 rounded-[20px] px-4 py-3 ${tone}`}>
      <Text numberOfLines={1} className="text-[11px] font-semibold text-gray-500">
        {label}
      </Text>
      <Text numberOfLines={1} adjustsFontSizeToFit className="mt-0.5 font-anton text-xl leading-[30px] text-[#1A1A1A]">
        {value}
      </Text>
    </View>
  );
}

export const Note = ({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) => (
  <View className="flex-row gap-3 rounded-[24px] bg-amber-50 p-4">
    <Icon size={18} color="#B45309" />
    <Text className="flex-1 text-[13px] font-medium leading-5 text-amber-900">{children}</Text>
  </View>
);

const styles = StyleSheet.create({ card: { boxShadow: "0 1px 3px rgba(0,0,0,0.04)" } });
