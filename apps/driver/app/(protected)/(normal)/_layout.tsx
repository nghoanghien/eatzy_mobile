import React from "react";
import { Stack } from "expo-router";

/** The messages open over the pages of the bar, which stay as they are behind it. */
export default function NormalLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#F7F7F7" } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="messages" options={{ animation: "fade" }} />
    </Stack>
  );
}
