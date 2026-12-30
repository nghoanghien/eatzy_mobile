import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MotiView, Pressable, haptic } from "@repo/ui";
import { count, shortVnd, vnd } from "../kit/format";
import { datesOf, shortSpan, type Span } from "./spans";
import { useTapped } from "./useTapped";

interface MoneyBarsProps {
  bars: { span: Span; amount: number; orders: number }[];
  picked: number;
  onPick: (at: number) => void;
  noun: string;
  /** The bars count things: they are no money. */
  isCount?: boolean;
  /** Over the place of the bars, when there is nothing in any of them. */
  empty: { title: string; text: string };
}

const HEIGHT = 150;
/** With more of them than that, all have to be narrow: they stay next to each other. */
const ROOMY = 6;

/** One bar for each week or month, or a single one. A tap looks at it alone. */
export function MoneyBars({ bars, picked, onPick, noun, isCount, empty }: MoneyBarsProps) {
  const [shown, tap] = useTapped(picked);
  const isEmpty = bars.every(({ amount }) => amount <= 0);
  const isAlone = bars.length === 1;
  const most = Math.max(1, ...bars.map(({ amount }) => amount));
  const isTight = bars.length > ROOMY;
  /** There is only room for the number of a month. */
  const labelOf = (span: Span) =>
    isAlone ? datesOf(span) : isTight ? String(Number(span.from.slice(5, 7))) : shortSpan(span);
  return (
    <View>
      <View className="flex-row">
        {bars.map(({ span, amount, orders }, i) => {
          const isPicked = shown === i;
          /** The bar slides up in it: a height that changes with every frame halts on a busy phone. */
          const height = amount > 0 ? Math.max(4, (amount / most) * HEIGHT) : 0;
          return (
            <Pressable
              key={span.from}
              disabled={isEmpty}
              onPress={() => {
                haptic.selection();
                tap(i);
                onPick(i);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${isAlone ? datesOf(span) : shortSpan(span)}: ${isCount ? "" : `${vnd(amount)}, `}${count(orders, noun)}`}
              accessibilityState={{ selected: isPicked }}
              className="items-center"
              style={styles.even}
            >
              <View className="w-full items-center justify-end border-b border-gray-200" style={styles.plot}>
                {amount > 0 ? (
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                    className={`mb-1 font-bold ${isTight ? "text-[9px]" : "text-[11px]"} ${isPicked ? "text-[#1A1A1A]" : "text-gray-400"}`}
                  >
                    {isCount ? amount : shortVnd(amount)}
                  </Text>
                ) : null}
                <View style={[styles.bar, isTight && styles.tight, isAlone && styles.alone, { height }]}>
                  <MotiView
                    from={{ translateY: height }}
                    animate={{ translateY: 0 }}
                    transition={{ type: "timing", duration: 500, delay: i * 40 }}
                    className={`h-full ${isPicked ? "bg-lime-500" : "bg-gray-200"}`}
                  />
                </View>
              </View>
              <Text
                numberOfLines={1}
                className={`mt-2 text-[10px] ${isPicked ? "font-bold text-[#1A1A1A]" : "font-semibold text-gray-400"}`}
              >
                {labelOf(span)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {isEmpty ? (
        <View pointerEvents="none" className="absolute inset-x-0 top-0 items-center justify-center" style={styles.plot}>
          <Text className="text-center text-[15px] font-bold text-[#1A1A1A]">{empty.title}</Text>
          <Text className="mt-1 text-center text-[13px] font-medium text-gray-400">{empty.text}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  even: { flex: 1 },
  // With room for the number over the highest one
  plot: { height: HEIGHT + 22 },
  bar: { width: "56%", maxWidth: 52, overflow: "hidden", borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  tight: { width: "62%", borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  alone: { width: 72, maxWidth: 72 },
});
