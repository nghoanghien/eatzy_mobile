import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { orderApi } from "@repo/api";
import { LoopView, SwipeSlider, sileo } from "@repo/app-ui";
import { useOfferAlert } from "@repo/hooks";
import { getErrorMessage } from "@repo/lib";
import type { OrderResponse } from "@repo/types";
import { MotiView, Overlay, Pressable, Timer } from "@repo/ui";
import { EarningCard } from "./EarningCard";
import { RouteLines } from "./RouteLines";

const OFFER_MS = 30_000;
const URGENT_S = 5;

/** The end of the offer: the server says it, otherwise it counts from when it came in. */
function useDeadline(offer: OrderResponse | null) {
  const [deadline, setDeadline] = useState(0);
  const id = offer?.id;
  const expiresAt = offer?.driverOfferExpiresAt;
  useEffect(() => {
    if (id) setDeadline(expiresAt ? Date.parse(expiresAt) : Date.now() + OFFER_MS);
  }, [id, expiresAt]);
  return deadline;
}

function useSecondsLeft(deadline: number, isOn: boolean) {
  const [left, setLeft] = useState(OFFER_MS / 1000);
  useEffect(() => {
    if (!isOn || !deadline) return;
    const tell = () => setLeft(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    tell();
    const timer = setInterval(tell, 250);
    return () => clearInterval(timer);
  }, [deadline, isOn]);
  return left;
}

interface OfferPopupProps {
  offer: OrderResponse | null;
  onAnswered: () => Promise<unknown>;
}

/** A new order: take it or leave it. Without an answer in time the backend accepts it, or gives it to another driver. */
export function OfferPopup({ offer, onAnswered }: OfferPopupProps) {
  // Answered already, and the list with the answer in it is on its way
  const [answeredId, setAnsweredId] = useState<number | null>(null);
  const isOpen = !!offer && offer.id !== answeredId;
  const [attempt, setAttempt] = useState(0);
  const [isBusy, setIsBusy] = useState(false);
  // It leaves with the order still on it
  const last = useRef(offer);
  if (offer) last.current = offer;
  const shown = last.current;

  const deadline = useDeadline(offer);
  const left = useSecondsLeft(deadline, isOpen);
  useOfferAlert(isOpen && offer && deadline ? { id: String(offer.id), expiresAt: deadline } : null, left);

  const answer = async (isYes: boolean) => {
    if (!offer || isBusy) return;
    setIsBusy(true);
    try {
      await (isYes ? orderApi.acceptOrderByDriver(offer.id) : orderApi.rejectOrderByDriver(offer.id));
      setAnsweredId(offer.id);
    } catch (error) {
      sileo.error({
        title: isYes ? "Could not take the order" : "Could not skip the order",
        description: getErrorMessage(error),
      });
      // The slider starts again
      setAttempt((n) => n + 1);
    } finally {
      setIsBusy(false);
      void onAnswered();
    }
  };

  const isUrgent = left <= URGENT_S;
  return (
    // Back does nothing: it has to be answered
    <Overlay visible={isOpen} onRequestClose={() => {}}>
      <View className="flex-1 items-center justify-center bg-black/50 px-4">
        {shown ? (
          <MotiView
            from={{ opacity: 0, scale: 0.92, translateY: 20 }}
            animate={{ opacity: 1, scale: 1, translateY: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="w-full max-w-[420px] rounded-[44px] bg-white px-6 pb-7 pt-4"
            style={styles.card}
          >
            <View className="mb-5 h-1.5 w-12 self-center rounded-full bg-gray-300" />
            <View className="mb-6 flex-row items-center justify-between px-2">
              <View>
                <Text className="mb-1 text-[10px] font-bold uppercase tracking-widest text-gray-400">
                  Order suggestion
                </Text>
                <Text className="text-xl font-black uppercase tracking-tight text-[#1A1A1A]">New opportunity</Text>
              </View>
              <View className="items-end">
                <Text className="mb-1 text-[10px] font-bold uppercase tracking-widest text-gray-400">Time</Text>
                <LoopView
                  key={isUrgent ? "urgent" : "calm"}
                  from={{ opacity: 1 }}
                  to={{ opacity: isUrgent ? 0.4 : 1 }}
                  duration={400}
                  reverse
                  style={styles.time}
                >
                  <Timer size={16} color={isUrgent ? "#EF4444" : "#65A30D"} strokeWidth={2.6} />
                  <Text
                    accessibilityLiveRegion="none"
                    className={`text-base font-bold ${isUrgent ? "text-red-500" : "text-lime-600"}`}
                  >
                    {left}s
                  </Text>
                </LoopView>
              </View>
            </View>
            <EarningCard order={shown} label="Expected earning" />
            <View className="my-7 px-3">
              <RouteLines order={shown} lines={3} />
            </View>
            <SwipeSlider
              key={`${shown.id}:${attempt}`}
              language="en"
              text="Slide to accept"
              isDisabled={isBusy}
              onComplete={() => void answer(true)}
            />
            <Pressable
              onPress={() => void answer(false)}
              disabled={isBusy}
              accessibilityRole="button"
              className="mt-3 h-14 items-center justify-center rounded-[28px] bg-gray-200/50 active:scale-95"
            >
              <Text className="text-[15px] font-bold text-gray-500">Skip</Text>
            </Pressable>
          </MotiView>
        ) : null}
      </View>
    </Overlay>
  );
}

const styles = StyleSheet.create({
  card: { boxShadow: "0 8px 32px rgba(0,0,0,0.12)" },
  time: { flexDirection: "row", alignItems: "center", gap: 6 },
});
