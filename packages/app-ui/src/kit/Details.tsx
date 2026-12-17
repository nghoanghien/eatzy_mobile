import React, { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { sileo } from "..";
import { Copy, Pressable, type LucideIcon } from "@repo/ui";

interface CardProps {
  title?: string;
  icon?: LucideIcon;
  aside?: ReactNode;
  /** Takes what is left of the height. */
  isTall?: boolean;
  children: ReactNode;
}

/** White card, with its name on a strip at the top. */
export function Card({ title, icon: Icon, aside, isTall, children }: CardProps) {
  return (
    <View className={`rounded-[32px] border border-gray-100/50 bg-white ${isTall ? "grow" : ""}`} style={styles.card}>
      {title ? (
        <View className="min-h-[56px] flex-row items-center gap-3 rounded-t-[32px] border-b border-gray-100/70 bg-gray-50/40 px-5 py-2.5">
          {Icon ? <Icon size={19} color="#9CA3AF" /> : null}
          <Text className="flex-1 text-base font-bold tracking-tight text-[#1A1A1A]">{title}</Text>
          {aside ? <View>{aside}</View> : null}
        </View>
      ) : null}
      <View className={isTall ? "grow p-5" : "p-5"}>{children}</View>
    </View>
  );
}

/** Small gray name of what stands below it. */
export const MICRO = "text-[10px] font-bold uppercase tracking-wider text-gray-400";

export const copy = async (text: string, what: string) => {
  await Clipboard.setStringAsync(text);
  sileo.success({ title: `Copied ${what}`, description: text });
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
        <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-50">
          <Icon size={18} color="#4B5563" />
        </View>
      ) : null}
      <View className="flex-1">
        <Text className={MICRO}>{label}</Text>
        {isText || !value ? (
          <Text className="mt-0.5 text-[15px] font-bold text-[#1A1A1A]">{text || "--"}</Text>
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
      accessibilityLabel={`Copy ${label}`}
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
    <View className={`flex-1 rounded-[24px] px-4 py-3 ${tone}`}>
      <Text numberOfLines={1} className={MICRO}>
        {label}
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        className="mt-0.5 font-anton text-xl font-bold leading-[30px] text-[#1A1A1A]"
      >
        {value}
      </Text>
    </View>
  );
}

/** What to keep in mind, on a green strip at the end. */
export const Note = ({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) => (
  <View className="flex-row items-center gap-3 rounded-[28px] border border-lime-100 bg-lime-50 p-4">
    <View className="h-8 w-8 items-center justify-center rounded-full bg-lime-100">
      <Icon size={16} color="#65A30D" strokeWidth={2.4} />
    </View>
    <Text className="flex-1 text-xs font-bold leading-[18px] text-lime-700">{children}</Text>
  </View>
);

const styles = StyleSheet.create({ card: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" } });
