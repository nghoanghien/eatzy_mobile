import React from "react";
import { authApi } from "@repo/api";
import { ForgotPassword, useAuthSheet } from "@repo/app-ui";

export function MobileForgotPasswordDrawer() {
  const { goTo } = useAuthSheet();
  return <ForgotPassword api={authApi} onLeave={() => goTo("/(public)/login")} />;
}
