import React from "react";
import { router } from "expo-router";
import { authApi } from "@repo/api";
import { ForgotPassword } from "@repo/app-ui";
import { useAuthDrawer } from "../context/AuthDrawerContext";

export function MobileForgotPasswordDrawer() {
  const { animateExit } = useAuthDrawer();
  return (
    <ForgotPassword api={authApi} language="vi" onLeave={() => animateExit(() => router.replace("/(public)/login"))} />
  );
}
