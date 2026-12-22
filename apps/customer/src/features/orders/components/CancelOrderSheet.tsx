import React, { forwardRef, useCallback, useImperativeHandle, useState } from "react";
import { Text, View } from "react-native";
import { orderApi } from "@repo/api";
import type { OrderResponse } from "@repo/types";
import { BlurredBackdrop, OnSheetAway, SheetEntrance, SheetPanel, SwipeSlider, sileo } from "@repo/app-ui";
import { Check, MotiView, Overlay, Pressable, X, haptic, useOverlayState } from "@repo/ui";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { CANCELLATION_REASONS } from "../constants";

interface CancelOrderSheetProps {
  onCancelled: (order: OrderResponse) => void;
}

export interface CancelOrderHandle {
  open: (order: OrderResponse) => void;
}

/** So long the slider says that it worked, before the sheet goes. */
const CONFIRMED_MS = 1300;
const BELOW = { opacity: 0, translateY: 14 };
/** The entrance of the other sheets that ask to slide. */
const ENTER = { type: "spring", stiffness: 240, damping: 28, mass: 0.9 } as const;
const POP = { type: "spring", stiffness: 420, damping: 22, mass: 0.6 } as const;

/** Why the order is cancelled, and the slider that does it. */
function CancelOrderSheet({ onCancelled }: CancelOrderSheetProps, ref: React.Ref<CancelOrderHandle>) {
  const { name, isOpen, setIsOpen } = useOverlayState();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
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

  const choose = (next: string) => {
    haptic.selection();
    setReason(next);
  };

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
    <Overlay visible={isOpen} name={name} animationType="panel" onRequestClose={close}>
      <OnSheetAway
        onAway={() => {
          setReason(null);
          setVisit((n) => n + 1);
        }}
      />
      <View className="flex-1 justify-end">
        <BlurredBackdrop shade="bg-black/50" onPress={close} />
        <SheetPanel stiffness={200} damping={25} maxWidth={480} bottom={20} className="bg-white">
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
                  <Reason text={text} isOn={text === reason} onPress={() => choose(text)} />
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

function Reason({ text, isOn, onPress }: { text: string; isOn: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: isOn }}
      className={`h-14 flex-row items-center justify-between gap-3 rounded-[20px] border px-4 active:scale-[0.98] ${
        isOn ? "border-red-200 bg-red-50" : "border-gray-100 bg-gray-50"
      }`}
    >
      <Text numberOfLines={1} className={`flex-1 text-[15px] font-bold ${isOn ? "text-red-600" : "text-gray-700"}`}>
        {text}
      </Text>
      <View
        className={`h-6 w-6 items-center justify-center rounded-full border-2 ${
          isOn ? "border-red-500" : "border-gray-300 bg-white"
        }`}
      >
        <MotiView
          animate={{ scale: isOn ? 1 : 0, opacity: isOn ? 1 : 0 }}
          transition={POP}
          className="absolute -inset-0.5 items-center justify-center rounded-full bg-red-500"
        >
          <Check size={14} color="#fff" strokeWidth={4} />
        </MotiView>
      </View>
    </Pressable>
  );
}

export default forwardRef(CancelOrderSheet);
