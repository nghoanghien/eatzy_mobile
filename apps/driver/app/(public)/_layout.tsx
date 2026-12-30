import React from "react";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthFullPage, AuthShell, SessionGuard, useAuthPage } from "@repo/app-ui";

export default function PublicLayout() {
  const page = useAuthPage();
  // These fill the screen, and are for somebody who is signed in
  if (page.startsWith("/application") || page.startsWith("/pending-review"))
    return (
      <>
        <SessionGuard title="Your session has expired" description="Log in to go on where you were." />
        <AuthFullPage>
          <Slot />
        </AuthFullPage>
      </>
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
