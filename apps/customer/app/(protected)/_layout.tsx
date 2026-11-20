import React from "react";
import { Stack, Redirect } from "expo-router";
import { useAuthStore } from "@repo/store";

/** Auth guard for every signed-in route (web: `(protected)` group + middleware). */
export default function ProtectedLayout() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (!isAuthenticated) {
    return <Redirect href="/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(normal)" />
      <Stack.Screen name="checkout" options={{ animation: "slide_from_right" }} />
    </Stack>
  );
}
