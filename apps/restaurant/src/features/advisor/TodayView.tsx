import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Columns, FadeUp, LoopView, sileo } from "@repo/app-ui";
import { count, shortVnd } from "@repo/app-ui/kit";
import { AnimatePresence, ArrowUp, CheckCheck, CloudSun, Info, MotiView, Pressable, Sparkles } from "@repo/ui";
import type { Briefing, PrepItem } from "@/services/restaurant-api/advisor";
import { tellFailure } from "@/shared/tell";
import { AdviceCard, Heading, Surface } from "./AdvisorParts";
import type { Advisor } from "./useAdvisor";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function dayOf(asOf: string) {
  const [year = 0, month = 1, day = 1] = asOf.split("-").map(Number);
  return `${DAYS[new Date(year, month - 1, day).getDay()]}, ${day}/${month}`;
}

interface TodayViewProps {
  data: Briefing;
  advisor: Advisor;
  onAsk: () => void;
}

export function TodayView({ data, advisor, onAsk }: TodayViewProps) {
  const { todo, doneCount, decide } = advisor;
  return (
    <View className="gap-3">
      <Hero data={data} onAsk={onAsk} />
      <Columns>
        <View className="gap-3">
          <FadeUp delay={80}>
            <Heading title="To do" note={doneCount > 0 ? `${doneCount} done or skipped` : undefined} />
          </FadeUp>
          <AnimatePresence>
            {todo.map((advice, i) => (
              <MotiView
                key={advice.key}
                from={{ opacity: 0, translateY: 20 }}
                animate={{ opacity: 1, translateY: 0 }}
                exit={{ opacity: 0, translateX: 60, scale: 0.96 }}
                transition={{ type: "timing", duration: 300, delay: Math.min(i, 4) * 60 }}
                exitTransition={{ type: "timing", duration: 180 }}
              >
                <AdviceCard
                  advice={advice}
                  isFirst={i === 0}
                  canDecide={!!advice.stored}
                  onDecide={async (decision) => {
                    try {
                      await decide(advice.stored!.id, decision);
                      if (decision === "APPLIED") sileo.success({ title: "Marked as done", description: advice.title });
                    } catch (error) {
                      tellFailure("Could not save your answer", error);
                    }
                  }}
                />
              </MotiView>
            ))}
          </AnimatePresence>
          {todo.length === 0 ? (
            <Surface className="items-center gap-2 py-8">
              <View className="h-12 w-12 items-center justify-center rounded-full bg-lime-100">
                <CheckCheck size={22} color="#4D7C0F" strokeWidth={2.4} />
              </View>
              <Text className="text-base font-bold text-[#1A1A1A]">Nothing left for today</Text>
              <Text className="text-center text-[13px] font-medium text-gray-500">
                The next briefing is written tomorrow morning.
              </Text>
            </Surface>
          ) : null}
        </View>
        <View className="gap-3">
          {data.prep.length > 0 ? (
            <FadeUp delay={160}>
              <View className="gap-3">
                <Heading title="Portions to prepare" note={count(data.prep.length, "dish", "dishes")} />
                <Prep items={data.prep} />
              </View>
            </FadeUp>
          ) : null}
          {data.notes.map((note) => (
            <View key={note} className="flex-row items-start gap-2.5 px-3">
              <Info size={15} color="#9CA3AF" style={styles.note} />
              <Text className="flex-1 text-xs font-medium leading-[18px] text-gray-500">{note}</Text>
            </View>
          ))}
        </View>
      </Columns>
    </View>
  );
}

function Hero({ data, onAsk }: { data: Briefing; onAsk: () => void }) {
  return (
    <View className="overflow-hidden rounded-[36px] bg-[#1A1A1A] p-5" style={styles.hero}>
      <LoopView
        from={{ opacity: 0.35, scale: 0.9 }}
        to={{ opacity: 0.7, scale: 1.15 }}
        duration={3600}
        reverse
        style={styles.glow}
      />
      <View className="flex-row items-center gap-2.5">
        <View className="h-9 w-9 items-center justify-center rounded-full bg-lime-400">
          <Sparkles size={17} color="#1A1A1A" strokeWidth={2.4} />
        </View>
        <Text className="flex-1 text-[13px] font-bold text-white/80">{dayOf(data.asOf)}</Text>
      </View>
      <Text className="mt-4 text-[22px] font-bold leading-[29px] tracking-tight text-white">{data.headline}</Text>
      {/* The server writes a whole sentence here */}
      {data.weather ? (
        <View className="mt-3 flex-row items-start gap-2 self-start rounded-[18px] bg-white/10 px-3 py-2">
          <CloudSun size={15} color="#FFFFFF" style={styles.weather} />
          <Text className="shrink text-xs font-semibold leading-[18px] text-white/90">{data.weather}</Text>
        </View>
      ) : null}
      {data.narration ? (
        <Text className="mt-2 text-sm font-medium leading-[22px] text-white/70">{data.narration}</Text>
      ) : null}
      <Pressable
        onPress={onAsk}
        accessibilityRole="button"
        accessibilityLabel="Ask the advisor"
        className="mt-5 h-12 flex-row items-center rounded-full bg-white/10 pl-5 pr-1.5 active:scale-[0.98]"
      >
        <Text className="flex-1 text-sm font-medium text-white/60">Ask about your store</Text>
        <View className="h-9 w-9 items-center justify-center rounded-full bg-lime-400">
          <ArrowUp size={17} color="#1A1A1A" strokeWidth={2.8} />
        </View>
      </Pressable>
    </View>
  );
}

/** All on one scale, so that the dishes can be compared. */
function Prep({ items }: { items: PrepItem[] }) {
  const most = Math.max(1, ...items.map(({ high, recommended }) => Math.max(high, recommended ?? 0)));
  return (
    <Surface className="gap-5">
      {items.map((item) => (
        <View key={item.dishId} className="gap-2.5">
          <View className="flex-row items-end gap-3">
            <View className="flex-1">
              <Text numberOfLines={1} className="text-[15px] font-bold tracking-tight text-[#1A1A1A]">
                {item.name}
              </Text>
              <Text className="mt-0.5 text-xs font-medium text-gray-500">
                {item.recommended !== null && item.usual !== null && item.recommended !== item.usual
                  ? `${Math.abs(item.recommended - item.usual)} ${item.recommended > item.usual ? "more" : "fewer"} than usual`
                  : `Sells about ${Math.round(item.likely)}`}
                {item.profitGain ? (
                  <Text className="font-bold text-lime-600"> · +{shortVnd(item.profitGain)} profit</Text>
                ) : null}
              </Text>
            </View>
            <Text className="font-anton text-2xl font-bold leading-[34px] text-[#1A1A1A]">
              {Math.round(item.recommended ?? item.likely)}
            </Text>
          </View>
          <View
            className="h-2 rounded-full bg-gray-100"
            accessible
            accessibilityLabel={`Sales between ${Math.round(item.low)} and ${Math.round(item.high)}`}
          >
            <View
              className="absolute h-2 rounded-full bg-lime-200"
              style={{ left: `${(item.low / most) * 100}%`, width: `${((item.high - item.low) / most) * 100}%` }}
            />
            <MotiView
              from={{ left: "0%" }}
              animate={{ left: `${((item.recommended ?? item.likely) / most) * 100}%` }}
              transition={{ type: "timing", duration: 600 }}
              className="absolute -top-1 -ml-2 h-4 w-4 rounded-full border-[3px] border-white bg-lime-600"
              style={styles.knob}
            />
          </View>
        </View>
      ))}
      <Text className="text-xs font-medium leading-[18px] text-gray-400">
        The light band is where sales end up on most days, the dot is what to prepare.
      </Text>
    </Surface>
  );
}

const styles = StyleSheet.create({
  hero: { boxShadow: "0 12px 30px rgba(0,0,0,0.15)" },
  glow: {
    position: "absolute",
    right: -70,
    top: -90,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(120,200,65,0.22)",
    boxShadow: "0 0 70px 30px rgba(120,200,65,0.22)",
  },
  knob: { boxShadow: "0 1px 4px rgba(0,0,0,0.25)" },
  weather: { marginTop: 1.5 },
  note: { marginTop: 1 },
});
