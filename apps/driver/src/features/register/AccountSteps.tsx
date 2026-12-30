import React from "react";
import { authApi } from "@repo/api";
import { OtherAccountError, PartnerSignUp, useAuthSheet } from "@repo/app-ui";
import { firstPage } from "@/features/auth/application";
import { SLOGAN } from "@/features/auth/LoginScreen";
import { signIn, signOut } from "@/features/auth/session";

/** The account of a driver. The documents need somebody who is signed in. */
export function AccountSteps() {
  const { goTo } = useAuthSheet();

  /** On to the documents, or to where an application that was already sent stands. */
  const enter = async (credentials: { email: string; password: string }) => {
    const user = await signIn(credentials);
    if (user.role?.name !== "DRIVER") {
      await signOut();
      throw new OtherAccountError();
    }
    const page = await firstPage();
    if (page === "/application") return false;
    goTo(page);
    return true;
  };

  return (
    <PartnerSignUp
      slogan={SLOGAN}
      title="Become a Partner"
      done={{
        subtitle: "Next we need a few documents. Have your ID, license and vehicle papers at hand.",
        buttonLabel: "Start My Application",
      }}
      register={authApi.registerDriver}
      verify={authApi.verifyEmailOtp}
      resend={authApi.resendVerification}
      enter={enter}
      onApply={() => goTo("/application")}
      onLogin={() => goTo("/login")}
    />
  );
}
