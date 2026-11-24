import React from "react";
import { AuthButton } from "@repo/app-ui";
import { Text, View } from "react-native";
import { CheckCircle, MotiView } from "@repo/ui";

/** Last step of the register and recovery sheets. */
export function AuthSuccess({
  title,
  subtitle,
  buttonLabel,
  onPress,
}: {
  title: string;
  subtitle: string;
  buttonLabel: string;
  onPress: () => void;
}) {
  return (
    <MotiView
      from={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{
        opacity: { type: "timing", duration: 300 },
        scale: { type: "spring", stiffness: 550, damping: 30 },
      }}
      className="items-center py-12 gap-8"
    >
      <View
        className="w-24 h-24 bg-lime-500 rounded-full items-center justify-center"
        style={{ boxShadow: "0 20px 50px rgba(120,200,65,0.3)" }}
      >
        <CheckCircle size={48} color="#FFFFFF" strokeWidth={2.5} />
      </View>
      <View className="gap-2">
        <Text className="text-4xl font-black text-gray-900 tracking-tighter text-center">{title}</Text>
        <Text className="text-base text-gray-400 font-medium italic text-center">{subtitle}</Text>
      </View>
      <AuthButton label={buttonLabel} hasArrow={false} onPress={onPress} />
    </MotiView>
  );
}
