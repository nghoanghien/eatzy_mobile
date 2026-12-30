import React from "react";
import { authApi } from "@repo/api";
import { ForgotPassword, useAuthSheet } from "@repo/app-ui";
import { SLOGAN } from "./LoginScreen";

export function ForgotPasswordScreen() {
  const { goTo } = useAuthSheet();
  return <ForgotPassword api={authApi} slogan={SLOGAN} onLeave={() => goTo("/login")} />;
}
