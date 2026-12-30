import React from "react";
import { ForgotPassword, useAuthSheet } from "@repo/app-ui";
import { restaurantApi } from "@/services/restaurant-api";
import { SLOGAN } from "./LoginScreen";

export function ForgotPasswordScreen() {
  const { goTo } = useAuthSheet();
  return <ForgotPassword api={restaurantApi.auth} slogan={SLOGAN} onLeave={() => goTo("/login")} />;
}
