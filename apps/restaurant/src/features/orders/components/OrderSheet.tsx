import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useIsTablet } from "@repo/app-ui";
import { Sheet, timeOf, type SheetState } from "@repo/app-ui/kit";
import {
  CheckCircle,
  ChevronRight,
  LoadingSpinner,
  MotiView,
  Pressable,
  X,
  XCircle,
  useSwipeConfirmation,
} from "@repo/ui";
import { REJECTION_REASONS } from "../constants/order.constants";
import type { RestaurantOrder } from "../types/order.types";
import { OrderReceipt } from "./OrderReceipt";
import { OrderWindow } from "./OrderWindow";

export interface OrderActions {
  /** Without it somebody else confirms and rejects orders. */
  decide?: {
    accept: (id: string) => Promise<boolean>;
    reject: (id: string, reason: string) => Promise<boolean>;
  };
  finish: (id: string) => Promise<boolean>;
  isBusy: boolean;
}

interface OrderSheetProps {
  sheet: SheetState & { session: number };
  order: RestaurantOrder | null;
  /** What the kitchen can do with it. Without them it is only to look at. */
  actions?: OrderActions;
}

/** One order, and the buttons for its next step. */
export function OrderSheet({ sheet, order, actions }: OrderSheetProps) {
  const [isRejecting, setIsRejecting] = useState(false);
  useEffect(() => setIsRejecting(false), [sheet.session, order?.id]);
  const isTablet = useIsTablet();
  if (!order) return null;

  const done = async (work: Promise<boolean>) => {
    if (await work) sheet.close();
  };
  const decide = actions?.decide;
  const footer = !actions ? null : order.status === "pending" ? (
    !decide ? (
      <Text className="flex-1 py-3 text-center text-sm font-semibold text-gray-500">
        Waiting for the counter to confirm it
      </Text>
    ) : isRejecting ? (
      <Reasons
        onClose={() => setIsRejecting(false)}
        onChoose={(reason) => done(decide.reject(order.id, reason))}
        code={order.code}
      />
    ) : (
      <MotiView
        key="actions"
        from={SHIFT_DOWN}
        animate={AT_REST}
        transition={TURN}
        className={isTablet ? "flex-1 flex-row gap-4" : "flex-1 gap-2.5"}
      >
        <Pressable
          onPress={() => void done(decide.accept(order.id))}
          disabled={actions.isBusy}
          accessibilityRole="button"
          className={`${BUTTON} ${isTablet ? "h-[60px] flex-1 rounded-2xl" : "h-[54px] rounded-3xl"} gap-3 ${
            actions.isBusy ? "bg-gray-400" : "bg-[#1A1A1A]"
          }`}
          style={styles.main}
        >
          {actions.isBusy ? (
            <LoadingSpinner size={20} color="#FFFFFF" />
          ) : (
            <>
              <Text className="text-base font-bold text-white">Confirm Order</Text>
              <View className="h-7 w-7 items-center justify-center rounded-full bg-primary">
                <CheckCircle size={16} color="#000000" strokeWidth={3} />
              </View>
            </>
          )}
        </Pressable>
        <Pressable
          onPress={() => setIsRejecting(true)}
          disabled={actions.isBusy}
          accessibilityRole="button"
          className={`${BUTTON} ${isTablet ? "h-[60px] flex-1 rounded-2xl" : "h-[54px] rounded-3xl"} gap-2 border-2 border-gray-200 bg-white active:border-red-100 active:bg-red-50`}
        >
          <XCircle size={20} color="#6B7280" />
          <Text className="text-base font-bold text-gray-500">Reject Order</Text>
        </Pressable>
      </MotiView>
    )
  ) : order.status === "in_progress" ? (
    <Pressable
      onPress={() => void done(actions.finish(order.id))}
      disabled={actions.isBusy}
      accessibilityRole="button"
      className={`h-[54px] flex-1 flex-row items-center justify-center gap-3 rounded-3xl active:scale-[0.98] ${
        actions.isBusy ? "bg-gray-400" : "bg-lime-500"
      }`}
      style={styles.ready}
    >
      {actions.isBusy ? (
        <LoadingSpinner size={20} color="#FFFFFF" />
      ) : (
        <>
          <Text className="text-base font-bold text-white">Mark as Ready</Text>
          <CheckCircle size={20} color="#FFFFFF" />
        </>
      )}
    </Pressable>
  ) : null;

  if (isTablet) return <OrderWindow sheet={sheet} order={order} footer={footer} />;
  return (
    <Sheet
      sheet={sheet}
      title="Order details"
      subtitle={`Order ID: #${order.code} · ${timeOf(order.createdAt)}`}
      footer={footer}
    >
      <OrderReceipt order={order} />
    </Sheet>
  );
}

const BUTTON = "flex-row items-center justify-center active:scale-[0.98]";
const SHIFT_DOWN = { opacity: 0, translateY: 10, translateX: 0 };
const SHIFT_RIGHT = { opacity: 0, translateX: 20, translateY: 0 };
const AT_REST = { opacity: 1, translateY: 0, translateX: 0 };
const TURN = { type: "timing", duration: 200 } as const;

interface ReasonsProps {
  code: string;
  onClose: () => void;
  onChoose: (reason: string) => Promise<void>;
}

/** Takes the place of the buttons. */
function Reasons({ code, onClose, onChoose }: ReasonsProps) {
  const { confirm } = useSwipeConfirmation();
  return (
    <MotiView
      key="reasons"
      from={SHIFT_RIGHT}
      animate={AT_REST}
      transition={TURN}
      className="flex-1 rounded-3xl border border-gray-100"
    >
      <View className="flex-row items-center justify-between border-b border-gray-100 py-2 pl-4 pr-2">
        <Text className="text-sm font-bold text-gray-800">Select reason</Text>
        <Pressable
          onPress={onClose}
          hitSlop={8}
          accessibilityLabel="Keep the order"
          className="h-9 w-9 items-center justify-center rounded-full active:bg-gray-100"
        >
          <X size={18} color="#374151" />
        </Pressable>
      </View>
      <ScrollView className="max-h-[216px]" showsVerticalScrollIndicator={false} contentContainerClassName="p-2">
        {REJECTION_REASONS.map((reason) => (
          <Pressable
            key={reason}
            onPress={() =>
              confirm({
                title: `Reject order #${code}?`,
                description: `The customer will be told: “${reason}”.`,
                confirmText: "Slide to reject",
                type: "danger",
                onConfirm: () => onChoose(reason),
              })
            }
            accessibilityRole="button"
            className="h-11 flex-row items-center justify-between rounded-xl px-3 active:bg-red-50"
          >
            <Text className="text-[13px] font-semibold text-gray-700">{reason}</Text>
            <ChevronRight size={16} color="#D1D5DB" />
          </Pressable>
        ))}
      </ScrollView>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  main: { boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1)" },
  ready: { boxShadow: "0 10px 15px -3px rgba(132,204,22,0.3)" },
});
