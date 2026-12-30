import React, { useEffect, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { Check, MotiView, Pressable } from "@repo/ui";
import { STEPS } from "./steps";

const WIDTH = 76;
/** How far the bar is scrolled for a step to be in the middle. */
const placeOf = (index: number) => Math.max(0, index - 1.8) * WIDTH;

interface StepBarProps {
  index: number;
  /** Up to here everything has been filled in: those can be opened again. */
  reached: number;
  onOpen: (index: number) => void;
}

/** The steps at the top of the page, with a line that fills up as they are done. */
export function StepBar({ index, reached, onOpen }: StepBarProps) {
  const scroller = useRef<ScrollView>(null);
  const [start] = useState({ x: placeOf(index), y: 0 });
  useEffect(() => {
    scroller.current?.scrollTo({ x: placeOf(index), animated: true });
  }, [index]);

  return (
    <ScrollView
      ref={scroller}
      // A draft may open at a later step
      contentOffset={start}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingHorizontal: 12, paddingVertical: 8 }}
    >
      <View>
        <View
          className="absolute h-1 overflow-hidden rounded-full bg-gray-200"
          style={{ top: 18, left: WIDTH / 2, right: WIDTH / 2 }}
        >
          <MotiView
            animate={{ translateX: -(STEPS.length - 1 - index) * WIDTH }}
            transition={{ type: "timing", duration: 500 }}
            className="h-full bg-lime-500"
            style={{ width: (STEPS.length - 1) * WIDTH }}
          />
        </View>
        <View className="flex-row">
          {STEPS.map(({ id, name }, i) => {
            const isDone = i < index;
            const isCurrent = i === index;
            return (
              <Pressable
                key={id}
                onPress={() => onOpen(i)}
                disabled={i > reached || isCurrent}
                accessibilityRole="button"
                accessibilityLabel={`Step ${i + 1}, ${name}`}
                accessibilityState={{ selected: isCurrent, disabled: i > reached }}
                className="items-center active:opacity-70"
                style={{ width: WIDTH }}
              >
                <View
                  className={`h-10 w-10 items-center justify-center rounded-2xl ${
                    isDone
                      ? "bg-lime-500"
                      : isCurrent
                        ? "border-4 border-lime-500 bg-white"
                        : "border-2 border-gray-200 bg-gray-100"
                  }`}
                >
                  {isDone ? (
                    <Check size={18} color="#1A1A1A" strokeWidth={3} />
                  ) : (
                    <Text className={`font-anton text-sm font-bold ${isCurrent ? "text-lime-600" : "text-gray-400"}`}>
                      {i + 1}
                    </Text>
                  )}
                </View>
                <Text
                  numberOfLines={1}
                  className={`mt-2 text-[10px] font-bold uppercase tracking-wider ${
                    isCurrent ? "text-lime-600" : isDone ? "text-[#1A1A1A]" : "text-gray-400"
                  }`}
                >
                  {name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
}
