import React, { type ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { BlurredBackdrop } from "@repo/app-ui";
import { SheetHeader, type SheetState } from "@repo/app-ui/kit";
import { Clock, Overlay, OverlayPanel, Pressable, X, type LucideIcon } from "@repo/ui";

const TONES = {
  lime: { box: "border-lime-200 bg-lime-100", text: "text-lime-700", ink: "#4D7C0F" },
  red: { box: "border-red-200 bg-red-100", text: "text-red-700", ink: "#B91C1C" },
  orange: { box: "border-orange-200 bg-orange-100", text: "text-orange-700", ink: "#C2410C" },
  yellow: { box: "border-yellow-200 bg-yellow-100", text: "text-yellow-700", ink: "#A16207" },
  blue: { box: "border-blue-200 bg-blue-100", text: "text-blue-700", ink: "#1D4ED8" },
  gray: { box: "border-gray-200 bg-gray-100", text: "text-gray-700", ink: "#374151" },
} as const;

export interface Badge {
  icon: LucideIcon;
  label: string;
  tone: keyof typeof TONES;
}

interface DetailsWindowProps {
  sheet: SheetState;
  title: string;
  id?: string;
  /** Instead of the id and the time. */
  note?: string;
  time?: string;
  badge?: Badge;
  width?: number;
  /** All in one colour and without lines, like a sheet. */
  isPlain?: boolean;
  /** Stays at the bottom, below what scrolls. */
  footer?: ReactNode;
  children: ReactNode;
}

/** The window of a tablet that shows an order or a transaction, as the web does. */
export function DetailsWindow({
  sheet,
  title,
  id,
  note,
  time,
  badge,
  width = 672,
  isPlain,
  footer,
  children,
}: DetailsWindowProps) {
  const { height } = useWindowDimensions();
  const tone = badge && TONES[badge.tone];
  return (
    <Overlay
      visible={sheet.isOpen}
      name={sheet.name}
      keepMounted={sheet.isPrepared}
      animationType="panel"
      onRequestClose={sheet.close}
    >
      <BlurredBackdrop name={sheet.backdropName} onPress={sheet.close} />
      <OverlayPanel damping={18} pointerEvents="box-none" className="h-full items-center justify-center px-4">
        <View
          className="w-full overflow-hidden rounded-[52px] border border-white/20 bg-[#F8F9FA]"
          style={[styles.window, { maxWidth: width, maxHeight: height * 0.9 }]}
        >
          {isPlain ? (
            <SheetHeader title={title} subtitle={note} onClose={sheet.close} />
          ) : (
            <View className="flex-row items-center justify-between gap-3 border-b border-gray-100 bg-white px-8 py-6">
              <View className="flex-1">
                <Text className="font-anton text-2xl font-bold uppercase leading-[34px] text-[#1A1A1A]">{title}</Text>
                {note ? <Text className="mt-1 text-sm font-medium text-gray-500">{note}</Text> : null}
                {id ? (
                  <View className="mt-1 flex-row items-center gap-2">
                    <Text className="text-sm font-medium text-gray-400">ID:</Text>
                    <View className="shrink rounded-full bg-gray-100 px-2.5 py-0.5">
                      <Text numberOfLines={1} className="text-sm font-bold text-gray-900">
                        {id}
                      </Text>
                    </View>
                    {time ? (
                      <>
                        <View className="mx-1 h-3.5 w-px bg-gray-300" />
                        <Clock size={14} color="#9CA3AF" />
                        <Text className="text-sm font-medium text-gray-500">{time}</Text>
                      </>
                    ) : null}
                  </View>
                ) : null}
              </View>
              {badge && tone ? (
                <View
                  className={`flex-row items-center gap-2 rounded-full border px-4 py-1.5 ${tone.box}`}
                  style={styles.badge}
                >
                  <badge.icon size={14} color={tone.ink} />
                  <Text className={`text-[11px] font-bold uppercase tracking-wider ${tone.text}`}>{badge.label}</Text>
                </View>
              ) : null}
              <Pressable
                onPress={sheet.close}
                accessibilityRole="button"
                accessibilityLabel="Close"
                className="h-12 w-12 items-center justify-center rounded-full bg-gray-100 active:scale-95 active:bg-gray-200"
              >
                <X size={20} color="#4B5563" />
              </Pressable>
            </View>
          )}
          <ScrollView
            className="shrink grow-0"
            showsVerticalScrollIndicator={false}
            contentContainerClassName={isPlain ? "gap-4 px-6 pb-4 pt-2" : "gap-5 p-6"}
          >
            {children}
          </ScrollView>
          {footer ? (
            <View className={`flex-row p-6 ${isPlain ? "pt-1" : "border-t border-gray-100 bg-white"}`}>{footer}</View>
          ) : null}
        </View>
      </OverlayPanel>
    </Overlay>
  );
}

interface CardProps {
  icon: LucideIcon;
  title: string;
  aside?: ReactNode;
  /** Rounder, for the long ones. */
  isLarge?: boolean;
  children: ReactNode;
}

/** A white card of the window, with its name on a gray strip. */
export const WindowCard = ({ icon: Icon, title, aside, isLarge, children }: CardProps) => (
  <View
    className={`overflow-hidden border border-gray-100/50 bg-white ${isLarge ? "rounded-[40px]" : "rounded-[36px]"}`}
    style={styles.card}
  >
    <View
      className={`flex-row items-center gap-2 border-b border-gray-50 bg-gray-50/30 px-6 ${isLarge ? "py-5" : "py-4"}`}
    >
      <Icon size={20} color="#9CA3AF" />
      <Text className="flex-1 text-base font-bold text-[#1A1A1A]">{title}</Text>
      {aside}
    </View>
    {children}
  </View>
);

/** Without a name. */
export const PlainCard = ({ className = "", children }: { className?: string; children: ReactNode }) => (
  <View className={`border border-gray-100/50 bg-white ${className}`} style={styles.card}>
    {children}
  </View>
);

export const WindowLine = ({ label, value, isRed }: { label: ReactNode; value: string; isRed?: boolean }) => (
  <View className="flex-row items-center justify-between gap-4">
    {typeof label === "string" ? <Text className="text-sm font-medium text-gray-500">{label}</Text> : label}
    <Text className={`text-sm font-bold ${isRed ? "text-red-500" : "text-gray-900"}`}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  window: { boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" },
  badge: { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" },
  card: { boxShadow: "0 4px 20px rgba(0,0,0,0.03)" },
});
