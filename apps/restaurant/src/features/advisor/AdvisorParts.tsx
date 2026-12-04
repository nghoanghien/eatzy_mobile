import React, { useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { EASE_WEB } from "@repo/app-ui";
import { Pill } from "@repo/app-ui/kit";
import {
  Boxes,
  Check,
  ChevronDown,
  Clock,
  LoadingSpinner,
  MessageSquare,
  MotiView,
  Pressable,
  Sparkles,
  Tag,
  Truck,
  UtensilsCrossed,
  X,
  haptic,
  type LucideIcon,
} from "@repo/ui";
import type { Advice } from "@/services/restaurant-api/advisor";

/** Name of a part of the page, with how many there are. */
export const Heading = ({ title, note }: { title: string; note?: string }) => (
  <View className="flex-row items-baseline justify-between px-2 pt-2">
    <Text className="text-lg font-bold tracking-tight text-[#1A1A1A]">{title}</Text>
    {note ? <Text className="text-xs font-semibold text-gray-400">{note}</Text> : null}
  </View>
);

export const Surface = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <View className={`rounded-[32px] border border-gray-100/60 bg-white p-5 ${className}`} style={styles.surface}>
    {children}
  </View>
);

/** Opens and closes with its real height, which is measured out of sight first. */
export function Folding({ isOpen, children }: { isOpen: boolean; children: ReactNode }) {
  const height = useSharedValue(0);
  const open = useSharedValue(isOpen ? 1 : 0);
  React.useEffect(() => {
    open.value = withTiming(isOpen ? 1 : 0, { duration: 260, easing: EASE_WEB });
  }, [isOpen, open]);
  const style = useAnimatedStyle(() => ({ height: height.value * open.value, opacity: open.value }));
  return (
    <Animated.View style={[styles.folding, style]} pointerEvents={isOpen ? "auto" : "none"}>
      <View
        style={styles.folded}
        onLayout={(e) => {
          height.value = e.nativeEvent.layout.height;
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}

export const Turning = ({ isOpen, color = "#9CA3AF" }: { isOpen: boolean; color?: string }) => (
  <MotiView animate={{ rotate: isOpen ? "180deg" : "0deg" }} transition={{ type: "timing", duration: 220 }}>
    <ChevronDown size={18} color={color} strokeWidth={2.4} />
  </MotiView>
);

/** Things to do or to check, one below the other. */
export const Points = ({ title, points }: { title: string; points: string[] }) =>
  points.length > 0 ? (
    <View className="gap-2">
      <Text className="text-xs font-bold text-gray-500">{title}</Text>
      {points.map((point) => (
        <View key={point} className="flex-row gap-2.5">
          <View className="mt-[7px] h-1.5 w-1.5 rounded-full bg-lime-500" />
          <Text className="flex-1 text-[13px] font-medium leading-5 text-gray-700">{point}</Text>
        </View>
      ))}
    </View>
  ) : null;

const AREAS: Record<string, { icon: LucideIcon; name: string }> = {
  REVIEW: { icon: MessageSquare, name: "Reviews" },
  INVENTORY: { icon: Boxes, name: "Stock" },
  PURCHASING: { icon: Truck, name: "Buying" },
  PRICING: { icon: Tag, name: "Prices" },
  HOURS: { icon: Clock, name: "Hours" },
  MENU: { icon: UtensilsCrossed, name: "Menu" },
};

interface AdviceCardProps {
  advice: Advice;
  isFirst: boolean;
  /** Without a number on the server yet there is nothing to answer. */
  canDecide: boolean;
  onDecide: (decision: "APPLIED" | "REJECTED") => Promise<unknown>;
}

/** One thing to do. The first is the one that matters most, and stands out. */
export function AdviceCard({ advice, isFirst, canDecide, onDecide }: AdviceCardProps) {
  const [isOpen, setIsOpen] = useState(isFirst);
  const [busy, setBusy] = useState<"APPLIED" | "REJECTED" | null>(null);
  const { icon: Icon, name } = AREAS[advice.category] ?? { icon: Sparkles, name: "Advice" };
  const hasMore = advice.suggestions.length + advice.checks.length > 0;

  const decide = async (decision: "APPLIED" | "REJECTED") => {
    haptic.light();
    setBusy(decision);
    try {
      await onDecide(decision);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Surface className="gap-3">
      <Pressable
        onPress={() => setIsOpen((now) => !now)}
        disabled={!hasMore}
        accessibilityRole="button"
        accessibilityState={{ expanded: hasMore ? isOpen : undefined }}
        className="gap-3 active:opacity-80"
      >
        <View className="flex-row items-center gap-3">
          <View
            className={`h-10 w-10 items-center justify-center rounded-full ${isFirst ? "bg-[#1A1A1A]" : "bg-gray-100"}`}
          >
            <Icon size={18} color={isFirst ? "#A3E635" : "#4B5563"} strokeWidth={2.3} />
          </View>
          <Text className="flex-1 text-[13px] font-bold text-gray-500">{name}</Text>
          {isFirst ? (
            // The pill keeps to the top of what it is in
            <View>
              <Pill label="Do this first" tone="green" />
            </View>
          ) : null}
          {hasMore ? <Turning isOpen={isOpen} /> : null}
        </View>
        <View className="gap-1">
          <Text className="text-base font-bold leading-[22px] tracking-tight text-[#1A1A1A]">{advice.title}</Text>
          {advice.detail ? (
            <Text className="text-[13px] font-medium leading-5 text-gray-500">{advice.detail}</Text>
          ) : null}
        </View>
      </Pressable>
      {hasMore ? (
        <Folding isOpen={isOpen}>
          <View className="gap-4 rounded-[24px] bg-gray-50 p-4">
            <Points title="What to do" points={advice.suggestions} />
            <Points title="Check first" points={advice.checks} />
          </View>
        </Folding>
      ) : null}
      {canDecide ? (
        <View className="flex-row gap-2">
          <Decide
            icon={X}
            label="Skip"
            isBusy={busy === "REJECTED"}
            disabled={!!busy}
            onPress={() => void decide("REJECTED")}
          />
          <Decide
            icon={Check}
            label="Done"
            isMain
            isBusy={busy === "APPLIED"}
            disabled={!!busy}
            onPress={() => void decide("APPLIED")}
          />
        </View>
      ) : null}
    </Surface>
  );
}

interface DecideProps {
  icon: LucideIcon;
  label: string;
  isMain?: boolean;
  isBusy: boolean;
  disabled: boolean;
  onPress: () => void;
}

const Decide = ({ icon: Icon, label, isMain, isBusy, disabled, onPress }: DecideProps) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityState={{ busy: isBusy, disabled }}
    className={`h-11 flex-row items-center justify-center gap-2 rounded-2xl active:scale-[0.97] ${
      isMain ? "flex-[2] bg-lime-500" : "flex-1 bg-gray-100"
    }`}
  >
    {isBusy ? (
      <LoadingSpinner size={16} color={isMain ? "#FFFFFF" : "#6B7280"} />
    ) : (
      <Icon size={16} color={isMain ? "#FFFFFF" : "#6B7280"} strokeWidth={2.8} />
    )}
    <Text className={`text-sm font-bold ${isMain ? "text-white" : "text-gray-600"}`}>{label}</Text>
  </Pressable>
);

interface MeterProps {
  /** 0 to 1. */
  value: number;
  color: string;
  /** Another point on the same line, as a thin mark. */
  mark?: number;
}

/** How full something is. Grows to its length when it comes on screen. */
export const Meter = ({ value, color, mark }: MeterProps) => (
  <View className="h-2 rounded-full bg-gray-100">
    <MotiView
      from={{ width: "0%" }}
      animate={{ width: `${Math.min(1, Math.max(0, value)) * 100}%` }}
      transition={{ type: "timing", duration: 600, easing: EASE_WEB }}
      className="h-2 rounded-full"
      style={{ backgroundColor: color }}
    />
    {mark === undefined ? null : (
      <View
        className="absolute -top-1 h-4 w-0.5 rounded-full bg-[#1A1A1A]"
        style={{ left: `${Math.min(1, Math.max(0, mark)) * 100}%` }}
      />
    )}
  </View>
);

const styles = StyleSheet.create({
  surface: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" },
  folding: { overflow: "hidden" },
  folded: { position: "absolute", left: 0, right: 0, top: 0 },
});
