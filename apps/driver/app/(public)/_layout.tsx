import React from "react";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { placeholderImages } from "@repo/ui";
import { DriverAuthShell } from "../../src/features/auth";

export default function DriverPublicLayout() {
  return (
    <>
      <StatusBar style="light" translucent />
      <DriverAuthShell heroImageSource={placeholderImages.vertical}>
        <Slot />
      </DriverAuthShell>
    </>
  );
}

