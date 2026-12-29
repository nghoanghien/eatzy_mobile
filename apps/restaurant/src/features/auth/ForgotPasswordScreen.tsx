import React from "react";
import { router } from "expo-router";
import { ForgotPassword } from "@repo/app-ui";
import { restaurantApi } from "@/services/restaurant-api";
import { AuthHero } from "./AuthHero";
import { SLOGAN } from "./LoginScreen";

export function ForgotPasswordScreen() {
  return (
    <AuthHero>
      <ForgotPassword api={restaurantApi.auth} slogan={SLOGAN} onLeave={() => router.replace("/login")} />
    </AuthHero>
  );
}
