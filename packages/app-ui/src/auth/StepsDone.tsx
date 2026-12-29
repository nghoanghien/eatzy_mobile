import React from "react";
import { Text, View } from "react-native";
import { CheckCircle, MotiView } from "@repo/ui";
import { AuthButton } from "./AuthParts";
import { useStepChange } from "./AuthShell";

interface StepsDoneProps {
  title: string;
  subtitle: string;
  buttonLabel: string;
  onPress: () => void;
}

/** The last step of a sheet, or of a part of it. */
export function StepsDone({ title, subtitle, buttonLabel, onPress }: StepsDoneProps) {
  useStepChange();
  return (
    <MotiView
      from={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        opacity: { type: "timing", duration: 300 },
        scale: { type: "spring", stiffness: 550, damping: 30 },
      }}
      className="items-center gap-8 py-8"
    >
      <View
        className="h-24 w-24 items-center justify-center rounded-full bg-lime-500"
        style={{ boxShadow: "0 20px 50px rgba(120,200,65,0.3)" }}
      >
        <CheckCircle size={48} color="#FFFFFF" strokeWidth={2.5} />
      </View>
      <View className="gap-2">
        <Text className="text-center text-4xl font-black tracking-tighter text-gray-900">{title}</Text>
        <Text className="text-center text-base font-medium italic text-gray-400">{subtitle}</Text>
      </View>
      <AuthButton label={buttonLabel} hasArrow={false} onPress={onPress} />
    </MotiView>
  );
}
