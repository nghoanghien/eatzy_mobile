import React from "react";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthShell } from "@repo/app-ui";

export default function PublicLayout() {
  return (
    <>
      <StatusBar style="light" />
      <AuthShell>
        <Slot />
      </AuthShell>
    </>
  );
}
