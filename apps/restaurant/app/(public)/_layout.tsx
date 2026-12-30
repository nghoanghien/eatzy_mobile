import React from "react";
import { Redirect, Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthFullPage, AuthShell, useAuthPage } from "@repo/app-ui";
import { useRestaurantSession } from "@/features/auth";

export default function PublicLayout() {
  const page = useAuthPage();
  const { status } = useRestaurantSession();
  // These fill the screen, and are for somebody who is signed in
  if (page.startsWith("/application") || page.startsWith("/pending-review"))
    return status === "authenticated" ? (
      <AuthFullPage>
        <Slot />
      </AuthFullPage>
    ) : (
      <Redirect href="/login" />
    );
  return (
    <>
      <StatusBar style="light" />
      <AuthShell>
        <Slot />
      </AuthShell>
    </>
  );
}
