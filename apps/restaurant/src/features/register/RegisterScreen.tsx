import React from "react";
import { OtherAccountError, PartnerSignUp, sileo, useAuthSheet } from "@repo/app-ui";
import { SLOGAN } from "@/features/auth/LoginScreen";
import { useSignIn } from "@/features/auth/session";
import { restaurantApi } from "@/services/restaurant-api";

/** An account for the owner of a store. What the store is comes after it. */
export function RegisterScreen() {
  const { goTo } = useAuthSheet();
  const signIn = useSignIn();

  const enter = async ({ email, password }: { email: string; password: string }) => {
    const { page, user } = await signIn(email, password).catch((failure: unknown) => {
      if (/does not belong to a store/.test(String((failure as Error | null)?.message))) throw new OtherAccountError();
      throw failure;
    });
    if (page === "/application") return false;
    sileo.success({ title: "Logged in", description: `Welcome back, ${user.name}` });
    goTo(page);
    return true;
  };

  return (
    <PartnerSignUp
      slogan={SLOGAN}
      title="Open Your Store"
      done={{
        subtitle: "Now tell us about your store. It takes two minutes.",
        buttonLabel: "Describe My Store",
      }}
      register={restaurantApi.auth.register}
      verify={(email, code) => restaurantApi.auth.verifyEmail(email, code)}
      resend={restaurantApi.auth.resendCode}
      enter={enter}
      onApply={() => goTo("/application")}
      onLogin={() => goTo("/login")}
    />
  );
}
