import React, { forwardRef, memo, useCallback, useImperativeHandle, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { orderApi } from "@repo/api";
import type { OrderResponse } from "@repo/types";
import { BlurredBackdrop, OnSheetAway, SheetEntrance, SheetPanel, SwipeSlider, sileo } from "@repo/app-ui";
import { Check, Overlay, Pressable, X, haptic, useOverlayState } from "@repo/ui";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { CANCELLATION_REASONS } from "../constants";

interface CancelOrderSheetProps {
  onCancelled: (order: OrderResponse) => void;
  /** Built out of sight, so that it comes up at the tap. */
  isPrepared: boolean;
}

export interface CancelOrderHandle {
  open: (order: OrderResponse) => void;
}

/** So long the slider says that it worked, before the sheet goes. */
const CONFIRMED_MS = 1300;
const BELOW = { opacity: 0, translateY: 14 };
/** The entrance of the other sheets that ask to slide. */
const ENTER = { type: "spring", stiffness: 240, damping: 28, mass: 0.9 } as const;
const POP = { stiffness: 420, damping: 22, mass: 0.6, useNativeDriver: true } as const;
const FADE = { duration: 120, useNativeDriver: true } as const;

/** Why the order is cancelled, and the slider that does it. */
function CancelOrderSheet({ onCancelled, isPrepared }: CancelOrderSheetProps, ref: React.Ref<CancelOrderHandle>) {
  const { name, isOpen, setIsOpen } = useOverlayState();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  /** How far each reason is marked. They move at the tap, before React has drawn anything for it. */
  const [marks] = useState(() => CANCELLATION_REASONS.map(() => new Animated.Value(0)));
  /** Another slider for the next try. */
  const [visit, setVisit] = useState(0);
  useImperativeHandle(ref, () => ({
    open: (next) => {
      setOrder(next);
      setIsOpen(true);
    },
  }));

  const close = useCallback(() => {
    if (!isSending) setIsOpen(false);
  }, [isSending, setIsOpen]);
  useMobileBackHandler(isOpen, close);

  const choose = useCallback(
    (chosen: number) => {
      haptic.selection();
      marks.forEach((mark, i) =>
        (i === chosen
          ? Animated.spring(mark, { ...POP, toValue: 1 })
          : Animated.timing(mark, { ...FADE, toValue: 0 })
        ).start(),
      );
      requestAnimationFrame(() => setReason(CANCELLATION_REASONS[chosen] ?? null));
    },
    [marks],
  );

  const submit = async () => {
    if (!order || !reason) return;
    setIsSending(true);
    try {
      await Promise.all([
        orderApi.cancelOrder(order.id, reason),
        new Promise((resolve) => setTimeout(resolve, CONFIRMED_MS)),
      ]);
      setIsOpen(false);
      onCancelled(order);
    } catch {
      sileo.error({ title: "Lỗi", description: "Không thể hủy đơn hàng" });
      setVisit((n) => n + 1);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Overlay visible={isOpen} name={name} keepMounted={isPrepared} animationType="panel" onRequestClose={close}>
      <OnSheetAway
        onAway={() => {
          setReason(null);
          marks.forEach((mark) => mark.setValue(0));
          setVisit((n) => n + 1);
        }}
      />
      <View className="flex-1 justify-end">
        <BlurredBackdrop shade="bg-black/50" onPress={close} />
        <SheetPanel
          stiffness={200}
          damping={25}
          maxWidth={480}
          maxHeight="92%"
          bottom={20}
          isFixed={isSending}
          className="bg-white"
        >
          <View className="px-6 pt-7" pointerEvents={isSending ? "none" : "auto"}>
            <Enter index={0}>
              <View className="flex-row items-start justify-between gap-4">
                <View className="flex-1">
                  <Text className="text-[22px] font-extrabold leading-[29px] tracking-tight text-[#1A1A1A]">
                    Why cancel this order?
                  </Text>
                  <Text numberOfLines={1} className="mt-1 text-[15px] font-medium leading-[22px] text-gray-500">
                    Order #{order?.id} · {order?.restaurant?.name}
                  </Text>
                </View>
                <Pressable
                  onPress={close}
                  accessibilityLabel="Keep the order"
                  className={`h-10 w-10 items-center justify-center rounded-full bg-gray-100 active:scale-95 ${
                    isSending ? "opacity-40" : ""
                  }`}
                >
                  <X size={20} color="#6B7280" />
                </Pressable>
              </View>
            </Enter>

            <View className="mt-5 gap-2.5" accessibilityRole="radiogroup">
              {CANCELLATION_REASONS.map((text, i) => (
                <Enter key={text} index={i + 1}>
                  <Reason text={text} index={i} mark={marks[i]!} isOn={text === reason} onPress={choose} />
                </Enter>
              ))}
            </View>

            <Enter index={CANCELLATION_REASONS.length + 1}>
              <View className="mt-6">
                <SwipeSlider
                  key={visit}
                  text={reason ? "Slide to cancel" : "Choose a reason first"}
                  type="danger"
                  language="en"
                  isDisabled={!reason}
                  onComplete={() => void submit()}
                />
              </View>
            </Enter>
          </View>
        </SheetPanel>
      </View>
    </Overlay>
  );
}

/** One after the other. */
function Enter({ index, children }: { index: number; children: React.ReactNode }) {
  return (
    <SheetEntrance from={BELOW} transition={{ ...ENTER, delay: 60 + index * 45 }}>
      {children}
    </SheetEntrance>
  );
}

interface ReasonProps {
  text: string;
  index: number;
  mark: Animated.Value;
  isOn: boolean;
  onPress: (index: number) => void;
}

const Reason = memo(function Reason({ text, index, mark, isOn, onPress }: ReasonProps) {
  const label = "text-[15px] font-bold";
  return (
    <Pressable
      onPress={() => onPress(index)}
      accessibilityRole="radio"
      accessibilityState={{ checked: isOn }}
      className="h-14 justify-center overflow-hidden rounded-[20px] active:scale-[0.98]"
    >
      <View className="absolute inset-0 rounded-[20px] border border-gray-100 bg-gray-50" />
      <Animated.View style={[StyleSheet.absoluteFill, styles.marked, { opacity: mark }]} />
      <View className="flex-row items-center justify-between gap-3 px-4">
        <View className="flex-1">
          <Text numberOfLines={1} className={`${label} text-gray-700`}>
            {text}
          </Text>
          <Animated.View
            style={[StyleSheet.absoluteFill, { opacity: mark }]}
            importantForAccessibility="no-hide-descendants"
          >
            <Text numberOfLines={1} className={`${label} text-red-600`}>
              {text}
            </Text>
          </Animated.View>
        </View>
        <View className="h-6 w-6 items-center justify-center rounded-full border-2 border-gray-300 bg-white">
          <Animated.View style={[styles.check, { opacity: mark, transform: [{ scale: mark }] }]}>
            <Check size={14} color="#fff" strokeWidth={4} />
          </Animated.View>
        </View>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  marked: { borderRadius: 20, borderWidth: 1, borderColor: "#FECACA", backgroundColor: "#FEF2F2" },
  // Over the grey ring as well
  check: {
    position: "absolute",
    top: -2,
    left: -2,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EF4444",
  },
});

export default forwardRef(CancelOrderSheet);
