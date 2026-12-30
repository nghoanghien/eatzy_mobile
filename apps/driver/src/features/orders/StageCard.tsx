import React, { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { TONES, vnd, type Tone } from "@repo/app-ui/kit";
import type { OrderResponse } from "@repo/types";
import {
  Bike,
  Check,
  ChefHat,
  CircleCheck,
  HandCoins,
  MotiView,
  Pressable,
  ShoppingBag,
  type LucideIcon,
} from "@repo/ui";
import { useHomeStore } from "@/features/home/homeStore";
import { stageOf } from "./driverOrder";
import { STAGE_TONES, arrivalText, cookingFor, isCash, itemsOf, likelyNotes, stageHint, wayText } from "./stageInfo";

/** The panel has room for that many dishes; all of them are in the details. */
const MOST_DISHES = 3;
const NOW_EVERY = 20_000;

function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), NOW_EVERY);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** The same in a few words, for the small panel. */
export function StageHint({ order }: { order: OrderResponse }) {
  const way = useHomeStore((s) => s.way);
  const { label, tone } = stageHint(order, way, useNow());
  const { back, front, dot } = TONES[tone];
  return (
    <MotiView
      key={tone}
      from={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className="flex-row items-center gap-1.5 rounded-full px-3 py-1.5"
      style={{ backgroundColor: back }}
    >
      <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: dot }} />
      <Text className="text-[13px] font-bold" style={{ color: front }}>
        {label}
      </Text>
    </MotiView>
  );
}

interface FrameProps {
  tone: Tone;
  icon: LucideIcon;
  title: string;
  text: string;
  /** The text is what matters now. */
  isStrong?: boolean;
  aside?: ReactNode;
  children?: ReactNode;
}

function Frame({ tone, icon: Icon, title, text, isStrong, aside, children }: FrameProps) {
  const { back, front, dot } = TONES[tone];
  return (
    <View className="gap-3.5 rounded-[32px] p-4" style={{ backgroundColor: back }}>
      <View className="flex-row items-center gap-3">
        <View className="h-11 w-11 items-center justify-center rounded-[18px] bg-white/80">
          <Icon size={21} color={dot} strokeWidth={2.4} />
        </View>
        <View className="flex-1">
          <Text numberOfLines={1} className="text-base font-bold leading-[21px] tracking-tight text-[#1A1A1A]">
            {title}
          </Text>
          <Text
            numberOfLines={1}
            className={isStrong ? "text-base font-extrabold leading-[21px]" : "text-[13px] font-medium leading-[21px]"}
            style={{ color: front }}
          >
            {text}
          </Text>
        </View>
        {aside}
      </View>
      {children}
    </View>
  );
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <View className="flex-1 rounded-[20px] bg-white/70 px-3.5 py-2.5">
    <Text className="text-[10px] font-bold uppercase tracking-widest text-gray-400">{label}</Text>
    <Text numberOfLines={1} className="mt-0.5 text-[15px] font-extrabold tracking-tight text-[#1A1A1A]">
      {value}
    </Text>
  </View>
);

/** What a driver needs in this state of the order, and in no other. */
export function StageCard({ order, onDetails }: { order: OrderResponse; onDetails: () => void }) {
  const stage = stageOf(order);
  const tone = STAGE_TONES[stage];
  if (stage === "DRIVER_ASSIGNED") return <Cooking order={order} tone={tone} />;
  if (stage === "READY") return <PickUp key={order.id} order={order} tone={tone} onDetails={onDetails} />;
  if (stage === "PICKED_UP") return <OnTheWay order={order} tone={tone} />;
  return isCash(order) ? (
    <Collect order={order} tone={tone} />
  ) : (
    <Frame
      tone="green"
      icon={CircleCheck}
      title="Already paid"
      text={`Nothing to collect. Hand over ${itemsOf(order)}.`}
    />
  );
}

/** Whether there is reason to hurry: how far it is, and how long the food has been on the stove. */
function Cooking({ order, tone }: { order: OrderResponse; tone: Tone }) {
  const way = useHomeStore((s) => s.way);
  return (
    <Frame tone={tone} icon={ChefHat} title="The store is cooking" text="You can take it once it is ready">
      <View className="flex-row gap-2">
        <Fact label="To the store" value={wayText(way)} />
        <Fact label="Cooking for" value={`${cookingFor(order, useNow())} min`} />
      </View>
    </Frame>
  );
}

/** The number for the counter, and the dishes to tick off before leaving. */
function PickUp({ order, tone, onDetails }: { order: OrderResponse; tone: Tone; onDetails: () => void }) {
  const [ticked, setTicked] = useState<readonly number[]>([]);
  const dishes = order.orderItems ?? [];
  const shown = dishes.length > MOST_DISHES ? dishes.slice(0, MOST_DISHES - 1) : dishes;
  const more = dishes.length - shown.length;
  const toggle = (id: number) =>
    setTicked((all) => (all.includes(id) ? all.filter((other) => other !== id) : [...all, id]));
  const isComplete = dishes.length > 0 && ticked.length === dishes.length;
  return (
    <Frame
      tone={tone}
      icon={ShoppingBag}
      title={isComplete ? "You have everything" : "Check the bag"}
      text={`Order #${order.id}`}
      aside={
        dishes.length > 0 ? (
          <Text className="overflow-hidden rounded-full bg-white/80 px-3 py-1.5 text-[13px] font-bold text-lime-800">
            {ticked.length}/{dishes.length}
          </Text>
        ) : null
      }
    >
      {dishes.length > 0 ? (
        <View className="rounded-[20px] bg-white/70 px-3.5 py-1">
          {shown.map(({ id, dish, quantity }) => {
            const isOn = ticked.includes(id);
            return (
              <Pressable
                key={id}
                onPress={() => toggle(id)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isOn }}
                className="h-10 flex-row items-center gap-3 active:opacity-60"
              >
                <View
                  className={`h-6 w-6 items-center justify-center rounded-full ${
                    isOn ? "bg-[#A3E635]" : "border-2 border-gray-300 bg-white"
                  }`}
                >
                  {isOn ? <Check size={14} color="#1A1A1A" strokeWidth={3.5} /> : null}
                </View>
                <Text
                  numberOfLines={1}
                  className={`flex-1 text-sm font-bold ${isOn ? "text-gray-400 line-through" : "text-[#1A1A1A]"}`}
                >
                  {quantity}x {dish?.name}
                </Text>
              </Pressable>
            );
          })}
          {more > 0 ? (
            <Pressable onPress={onDetails} accessibilityRole="button" className="h-10 justify-center active:opacity-60">
              <Text className="text-[13px] font-bold text-lime-700">And {more} more in the details</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </Frame>
  );
}

/** When it will be there, what the customer asked for, and whether change is needed. */
function OnTheWay({ order, tone }: { order: OrderResponse; tone: Tone }) {
  const way = useHomeStore((s) => s.way);
  return (
    <Frame
      tone={tone}
      icon={Bike}
      title={`On the way to ${order.customer?.name ?? "the customer"}`}
      text={isCash(order) ? `Have change ready for ${vnd(order.totalAmount)}` : "Already paid, nothing to collect"}
    >
      <View className="flex-row gap-2">
        <Fact label="Left to drive" value={wayText(way)} />
        <Fact label="Arrive at" value={arrivalText(way)} />
      </View>
      {order.specialInstructions ? (
        <Text numberOfLines={2} className="px-1 text-[13px] font-medium italic leading-[18px] text-[#1A1A1A]">
          “{order.specialInstructions}”
        </Text>
      ) : null}
    </Frame>
  );
}

/** The sum at the door, and the change for the note that the customer gives. */
function Collect({ order, tone }: { order: OrderResponse; tone: Tone }) {
  const [given, setGiven] = useState<number | null>(null);
  const notes = likelyNotes(order.totalAmount);
  const change = given === null ? null : given - order.totalAmount;
  return (
    <Frame
      tone={tone}
      icon={HandCoins}
      title={`Collect ${vnd(order.totalAmount)}`}
      text={change === null ? "Tap what the customer gives you" : `Give back ${vnd(change)}`}
      isStrong={change !== null}
    >
      {notes.length > 0 ? (
        <View className="flex-row gap-2">
          {notes.map((note) => {
            const isOn = note === given;
            return (
              <Pressable
                key={note}
                onPress={() => setGiven(isOn ? null : note)}
                accessibilityRole="radio"
                accessibilityLabel={`The customer gives ${vnd(note)}`}
                accessibilityState={{ checked: isOn }}
                className="h-10 flex-1 items-center justify-center rounded-full active:scale-95"
                style={isOn ? styles.chosen : styles.note}
              >
                <Text className={`text-sm font-bold ${isOn ? "text-white" : "text-[#1A1A1A]"}`}>{note / 1000}k</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </Frame>
  );
}

const styles = StyleSheet.create({
  note: { backgroundColor: "rgba(255,255,255,0.7)" },
  chosen: { backgroundColor: "#1A1A1A" },
});
