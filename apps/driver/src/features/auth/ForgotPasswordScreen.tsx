import React from "react";
import { router } from "expo-router";
import { authApi } from "@repo/api";
import { ForgotPassword } from "@repo/app-ui";
import { AuthHero } from "./AuthHero";
import { SLOGAN } from "./LoginScreen";

export function ForgotPasswordScreen() {
  return (
    <AuthHero>
      <ForgotPassword api={authApi} slogan={SLOGAN} onLeave={() => router.replace("/login")} />
    </AuthHero>
  );
}
