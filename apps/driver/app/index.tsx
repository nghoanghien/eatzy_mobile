import React from "react";
import { Redirect } from "expo-router";
import { useAuthStore } from "@repo/store";

export default function Index() {
  const { isAuthenticated } = useAuthStore();
  console.log("[Driver Index] Redirecting. isAuthenticated:", isAuthenticated);
  return <Redirect href={isAuthenticated ? "/(protected)/home" : "/(public)/login"} />;
}
