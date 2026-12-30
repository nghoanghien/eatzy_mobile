import React, { useState } from "react";
import { Redirect } from "expo-router";
import { useAuthStore } from "@repo/store";
import { AccountSteps } from "./AccountSteps";

/** To become a driver: first an account, and then the documents. */
export function RegisterScreen() {
  // Who has an account and has not applied yet goes on with the documents
  const [isSignedIn] = useState(() => useAuthStore.getState().isAuthenticated);
  return isSignedIn ? <Redirect href="/application" /> : <AccountSteps />;
}
