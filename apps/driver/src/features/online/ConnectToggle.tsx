import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { BackdropBlur, LoopView } from "@repo/app-ui";
import { LoaderCircle, Power, Pressable, useSwipeConfirmation } from "@repo/ui";

interface ConnectToggleProps {
  isOnline: boolean;
  isBusy: boolean;
  onToggle: () => Promise<unknown>;
}

/** Glass pill to go online, green and round once the driver is. Both ways have to be confirmed. */
export function ConnectToggle({ isOnline, isBusy, onToggle }: ConnectToggleProps) {
  const { confirm } = useSwipeConfirmation();
  const ask = () =>
    confirm({
      title: isOnline ? "Go offline" : "Go online",
      description: isOnline ? "You will not get any new orders." : "Orders near you will be offered to you.",
      confirmText: isOnline ? "Slide to go offline" : "Slide to go online",
      type: isOnline ? "warning" : "success",
      onConfirm: async () => {
        await onToggle();
      },
    });
  const size = isOnline ? 28 : 20;

  return (
    <Pressable
      onPress={ask}
      disabled={isBusy}
      accessibilityRole="switch"
      accessibilityLabel="Take orders"
      accessibilityState={{ checked: isOnline, busy: isBusy }}
      className={`h-14 flex-row items-center justify-center gap-3 active:scale-95 ${isOnline ? "w-14" : "px-6"} ${
        isBusy ? "opacity-50" : ""
      }`}
      style={styles.button}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.face]}>
        <BackdropBlur radius={24} fallbackColor="rgba(247,247,247,0.92)" />
        <View
          className={`absolute inset-0 rounded-[28px] border border-white/40 ${isOnline ? "bg-lime-500" : "bg-white/20"}`}
        />
      </View>
      {isBusy ? (
        <LoopView from={{ rotate: 0 }} to={{ rotate: 360 }} duration={1000}>
          <LoaderCircle size={size} color="#000000" />
        </LoopView>
      ) : (
        <Power size={size} color="#000000" strokeWidth={3} />
      )}
      {isOnline ? null : (
        <Text className="font-anton text-lg font-bold uppercase tracking-tighter text-black">
          {isBusy ? "Connecting" : "Go online"}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { borderRadius: 28, boxShadow: "0 8px 32px rgba(0,0,0,0.12)" },
  face: { borderRadius: 28, overflow: "hidden" },
});
