import React from "react";
import { Redirect } from "expo-router";
import { useAuthStore } from "@repo/store";

export default function Index() {
  const { isAuthenticated } = useAuthStore();
  return <Redirect href={isAuthenticated ? "/(protected)/dashboard" : "/(public)/login"} />;
}
