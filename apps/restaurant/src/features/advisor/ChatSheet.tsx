import React, { memo, useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppModal, LoopView } from "@repo/app-ui";
import { Segmented, SheetHeader, copy, type SheetState } from "@repo/app-ui/kit";
import { ArrowUp, MotiView, Pressable, ShieldCheck, Sparkles, useKeyboardInset } from "@repo/ui";
import { LONGEST_QUESTION, type ChatAnswer, type ChatMode } from "@/services/restaurant-api/advisor";
import type { Turn, useAdvisorChat } from "./useAdvisorChat";

const MODES = [
  { id: "single", label: "Ask AI" },
  { id: "multi", label: "Deep look" },
  { id: "rule", label: "Quick" },
] as const satisfies readonly { id: ChatMode; label: string }[];

const HINTS: Record<ChatMode, string> = {
  single: "Picks the figures of your store and answers in a few seconds.",
  multi: "Several experts look at it together, up to 20 seconds.",
  rule: "Answers at once, from fixed phrases.",
};

/** In the language of the answers. */
const EXAMPLES = [
  "Hôm nay nên chuẩn bị bao nhiêu phần?",
  "Khách đang phàn nàn điều gì?",
  "Nguyên liệu nào sắp hết?",
  "Tuần này doanh thu thế nào và nên làm gì?",
];

const EXPERTS: Record<string, string> = {
  review: "reviews",
  demand_ops: "demand and stock",
  pricing_menu: "prices and menu",
};
const SOURCES: Record<string, string> = {
  review_summary: "review summary",
  review_alerts: "review alerts",
  demand_forecast: "sales forecast",
  forecast: "sales forecast",
  inventory_plan: "buying plan",
  ingredient_stock: "stock",
  dish_ingredients: "recipes",
  opening_hours: "opening hours",
  browse_hourly: "store visits",
  revenue_orders: "sales and orders",
  promo_ideas: "offers",
  elasticity: "price tests",
  menu_matrix: "menu overview",
  combo_rules: "combos",
};
const named = (names: Record<string, string>, ids: string[]) =>
  [...new Set(ids.map((id) => names[id] ?? id.replace(/_/g, " ")))].join(", ");

interface ChatSheetProps {
  sheet: SheetState;
  chat: ReturnType<typeof useAdvisorChat>;
  /** Without a model only the fixed phrases answer. */
  hasModel: boolean;
}

export function ChatSheet({ sheet, chat, hasModel }: ChatSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: keyboard } = useKeyboardInset();
  const [picked, setPicked] = useState<ChatMode>("single");
  const mode: ChatMode = hasModel ? picked : "rule";
  const { turns, isWaiting, ask, again } = chat;
  const list = useRef<ScrollView>(null);

  // The keyboard height is negative while it is open
  const lifted = useAnimatedStyle(() => ({ paddingBottom: Math.max(0, -keyboard.value - insets.bottom) }));

  return (
    <AppModal
      visible={sheet.isOpen}
      name={sheet.name}
      backdropName={sheet.backdropName}
      keepMounted={sheet.isPrepared}
      onClose={sheet.close}
      height="92%"
      isBlurred
    >
      <SheetHeader title="Ask the advisor" onClose={sheet.close} />
      <Animated.View style={[styles.fill, lifted]}>
        {hasModel ? (
          <View className="gap-2 px-3 pb-2">
            <Segmented segments={MODES} value={mode} onChange={setPicked} />
            <Text className="px-2 text-xs font-medium text-gray-500">{HINTS[mode]}</Text>
          </View>
        ) : null}
        <ScrollView
          ref={list}
          style={styles.fill}
          contentContainerStyle={styles.turns}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => turns.length > 0 && list.current?.scrollToEnd({ animated: true })}
        >
          {turns.length === 0 ? (
            <Welcome onPick={(question) => ask(question, mode)} />
          ) : (
            turns.map((turn) => <TurnView key={turn.id} turn={turn} onAgain={() => again(turn, mode)} />)
          )}
        </ScrollView>
        <Composer isBusy={isWaiting} onSend={(question) => ask(question, mode)} />
      </Animated.View>
    </AppModal>
  );
}

const Welcome = ({ onPick }: { onPick: (question: string) => void }) => (
  <View className="items-center gap-5 pt-8">
    <View className="h-16 w-16 items-center justify-center rounded-full bg-[#1A1A1A]">
      <Sparkles size={26} color="#A3E635" strokeWidth={2.2} />
    </View>
    <View className="items-center gap-1 px-6">
      <Text className="text-lg font-bold tracking-tight text-[#1A1A1A]">What would you like to know?</Text>
      <Text className="text-center text-[13px] font-medium leading-5 text-gray-500">
        It reads the orders, the reviews and the stock of your own store.
      </Text>
    </View>
    <View className="w-full gap-2">
      {EXAMPLES.map((question, i) => (
        <MotiView
          key={question}
          from={{ opacity: 0, translateY: 14 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={{ type: "timing", duration: 260, delay: i * 50 }}
        >
          <Pressable
            onPress={() => onPick(question)}
            accessibilityRole="button"
            className="min-h-[48px] justify-center rounded-[24px] border border-gray-100 bg-white px-5 py-3 active:scale-[0.98]"
          >
            <Text className="text-sm font-semibold leading-5 text-gray-800">{question}</Text>
          </Pressable>
        </MotiView>
      ))}
    </View>
  </View>
);

/** A question and what came back. Typing below must not draw all of them again. */
const TurnView = memo(
  function TurnView({ turn, onAgain }: { turn: Turn; onAgain: () => void }) {
    const { question, answer, hasFailed, mode } = turn;
    return (
      <View className="gap-3">
        <MotiView
          from={{ opacity: 0, scale: 0.5, translateY: 10 }}
          animate={{ opacity: 1, scale: 1, translateY: 0 }}
          transition={{ type: "spring", stiffness: 250, damping: 25 }}
          style={[styles.bubble, styles.mine]}
        >
          <Text className="text-[15px] leading-[21px] tracking-tight text-white">{question}</Text>
        </MotiView>
        {answer ? (
          <Answer answer={answer} />
        ) : hasFailed ? (
          <View style={[styles.bubble, styles.theirs]} className="gap-2">
            <Text className="text-[15px] leading-[21px] text-gray-800">The advisor could not answer right now.</Text>
            <Pressable
              onPress={onAgain}
              accessibilityRole="button"
              className="h-10 items-center justify-center self-start rounded-2xl bg-gray-100 px-4 active:scale-95"
            >
              <Text className="text-[13px] font-bold text-gray-700">Try again</Text>
            </Pressable>
          </View>
        ) : (
          <Thinking text={mode === "multi" ? "The experts are looking at your store" : "Thinking"} />
        )}
      </View>
    );
  },
  (before, after) => before.turn === after.turn,
);

function Answer({ answer }: { answer: ChatAnswer }) {
  const proof = answer.isFallback
    ? "The AI is busy, so the fixed rules answered"
    : answer.isRedacted
      ? "Left out a figure that could not be confirmed"
      : answer.checkedNumbers > 0
        ? `${answer.checkedNumbers} figures checked against your data`
        : "";
  const from = [
    answer.agents.length > 0 ? `Experts: ${named(EXPERTS, answer.agents)}` : "",
    answer.sources.length > 0 ? `From: ${named(SOURCES, answer.sources)}` : "",
  ].filter(Boolean);
  return (
    <MotiView
      from={{ opacity: 0, scale: 0.6, translateY: 10 }}
      animate={{ opacity: 1, scale: 1, translateY: 0 }}
      transition={{ type: "spring", stiffness: 250, damping: 25 }}
      style={[styles.bubble, styles.theirs]}
    >
      <Pressable onLongPress={() => void copy(answer.text, "the answer")} accessibilityHint="Hold to copy">
        <Text className="text-[15px] leading-[23px] tracking-tight text-gray-800">{answer.text}</Text>
        {proof ? (
          <View className="mt-3 flex-row items-center gap-1.5">
            <ShieldCheck size={14} color="#65A30D" />
            <Text className="flex-1 text-xs font-semibold text-lime-700">{proof}</Text>
          </View>
        ) : null}
        {from.map((line) => (
          <Text key={line} className="mt-1 text-xs font-medium leading-[18px] text-gray-500">
            {line}
          </Text>
        ))}
      </Pressable>
    </MotiView>
  );
}

const Thinking = ({ text }: { text: string }) => (
  <MotiView
    from={{ opacity: 0, translateY: 10, scale: 0.8 }}
    animate={{ opacity: 1, translateY: 0, scale: 1 }}
    className="flex-row items-center gap-3"
    style={[styles.bubble, styles.theirs]}
  >
    <View className="flex-row gap-1">
      {[0, 1, 2].map((i) => (
        <LoopView key={i} from={{ translateY: 0 }} to={{ translateY: -4 }} duration={500} delay={i * 150} reverse>
          <View className="h-1.5 w-1.5 rounded-full bg-gray-500" />
        </LoopView>
      ))}
    </View>
    <Text className="shrink text-[13px] font-semibold text-gray-500">{text}</Text>
  </MotiView>
);

/** Keeps the draft to itself, so typing does not draw the answers again. */
function Composer({ isBusy, onSend }: { isBusy: boolean; onSend: (question: string) => boolean }) {
  const [text, setText] = useState("");
  const isOff = isBusy || !text.trim();
  const input = useRef<TextInput>(null);
  useEffect(() => () => input.current?.blur(), []);
  return (
    <View className="flex-row items-end gap-2 rounded-t-[32px] bg-white px-3 pb-3 pt-3" style={styles.composer}>
      <TextInput
        ref={input}
        value={text}
        onChangeText={setText}
        multiline
        maxLength={LONGEST_QUESTION}
        placeholder="Ask about your store"
        placeholderTextColor="#9CA3AF"
        accessibilityLabel="Your question"
        className="max-h-[120px] min-h-[48px] flex-1 rounded-[24px] bg-gray-100 px-5 py-3 text-[15px] leading-[21px] text-gray-900"
      />
      <Pressable
        onPress={() => {
          if (onSend(text)) setText("");
        }}
        disabled={isOff}
        accessibilityRole="button"
        accessibilityLabel="Send the question"
        accessibilityState={{ disabled: isOff, busy: isBusy }}
        className={`h-12 w-12 items-center justify-center rounded-full active:scale-90 ${isOff ? "bg-gray-200" : "bg-lime-500"}`}
      >
        <ArrowUp size={20} color={isOff ? "#9CA3AF" : "#FFFFFF"} strokeWidth={2.8} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  turns: { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 24, gap: 20, flexGrow: 1 },
  // The bubbles of the chat with a customer
  bubble: { borderRadius: 24, paddingHorizontal: 16, paddingVertical: 12 },
  mine: {
    alignSelf: "flex-end",
    maxWidth: "80%",
    borderBottomRightRadius: 8,
    backgroundColor: "#A6D883",
    transformOrigin: "bottom right",
    boxShadow: "0 0 24px rgba(0,0,0,0.14)",
  },
  theirs: {
    alignSelf: "flex-start",
    maxWidth: "92%",
    borderBottomLeftRadius: 8,
    borderWidth: 2,
    borderColor: "#FFFFFF",
    backgroundColor: "#FBFCFC",
    transformOrigin: "bottom left",
    boxShadow: "0 0 20px rgba(0,0,0,0.1)",
  },
  composer: { boxShadow: "0 -4px 20px rgba(0,0,0,0.05)" },
});
