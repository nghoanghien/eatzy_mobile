import React from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { usePageSide } from "@repo/app-ui";
import { Button } from "@repo/app-ui/kit";
import { Check, CheckCircle, GraduationCap, MotiView, Search } from "@repo/ui";

const STAGES = [
  { icon: Check, title: "Application sent", text: "We have received your documents.", isDone: true },
  { icon: Search, title: "Checking your documents", text: "This takes one to three working days.", isDone: false },
  { icon: GraduationCap, title: "Short course", text: "Learn how orders work, then start driving.", isDone: false },
];

export function PendingReviewScreen() {
  const insets = useSafeAreaInsets();
  const side = usePageSide(520, 20);
  return (
    <View
      className="flex-1 bg-[#F7F7F7]"
      style={{ paddingHorizontal: side, paddingTop: insets.top + 56, paddingBottom: insets.bottom + 20 }}
    >
      <StatusBar style="dark" />
      <MotiView
        from={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className="h-24 w-24 items-center justify-center self-center rounded-full bg-lime-500"
        style={{ boxShadow: "0 20px 50px rgba(120,200,65,0.3)" }}
      >
        <CheckCircle size={48} color="#FFFFFF" strokeWidth={2.5} />
      </MotiView>
      <Text className="mt-8 text-center text-3xl font-black tracking-tight text-[#1A1A1A]">Application Submitted</Text>
      <Text className="mt-2 text-center text-sm font-medium text-gray-500">
        We will send you an email as soon as there is news.
      </Text>
      <View className="mt-10 gap-3">
        {STAGES.map(({ icon: Icon, title, text, isDone }, i) => (
          <MotiView
            key={title}
            from={{ opacity: 0, translateY: 20 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: "timing", duration: 400, delay: 150 + i * 100 }}
            className="flex-row items-center gap-4 rounded-[28px] border border-gray-100 bg-white p-4"
          >
            <View
              className={`h-11 w-11 items-center justify-center rounded-full ${isDone ? "bg-lime-500" : "bg-gray-100"}`}
            >
              <Icon size={20} color={isDone ? "#FFFFFF" : "#9CA3AF"} strokeWidth={2.6} />
            </View>
            <View className="flex-1">
              <Text className={`text-[15px] font-bold ${isDone ? "text-[#1A1A1A]" : "text-gray-500"}`}>{title}</Text>
              <Text className="mt-0.5 text-xs font-medium text-gray-400">{text}</Text>
            </View>
          </MotiView>
        ))}
      </View>
      <View className="flex-1" />
      <View className="flex-row">
        <Button label="Back to Log In" onPress={() => router.replace("/login")} />
      </View>
    </View>
  );
}
