import React from "react";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { placeholderImages } from "@repo/ui";
import { RestaurantAuthShell } from "../../src/features/auth";

export default function RestaurantPublicLayout() {
  return (
    <>
      <StatusBar style="light" translucent />
      <RestaurantAuthShell heroImageSource={placeholderImages.vertical}>
        <Slot />
      </RestaurantAuthShell>
    </>
  );
}

