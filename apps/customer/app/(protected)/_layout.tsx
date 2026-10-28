import React from "react";
import { Stack, Redirect } from "expo-router";
import { useAuthStore } from "@repo/store";

export default function ProtectedLayout() {
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return <Redirect href="/(public)/login" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
