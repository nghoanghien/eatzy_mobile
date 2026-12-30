import React, { useEffect } from "react";
import { Slot } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import { AuthShell, useAuthPage } from "@repo/app-ui";
import { HERO_IMAGES } from "../../src/features/auth";

export default function PublicLayout() {
  const page = useAuthPage();

  useEffect(() => {
    // Preload all 3 auth hero images into memory/disk cache to eliminate decode lag
    Image.prefetch(HERO_IMAGES.login);
    Image.prefetch(HERO_IMAGES.register);
    Image.prefetch(HERO_IMAGES.forgot);
  }, []);

  const hero = page.includes("register")
    ? HERO_IMAGES.register
    : page.includes("forgot")
      ? HERO_IMAGES.forgot
      : HERO_IMAGES.login;

  return (
    <>
      <StatusBar style="light" translucent />
      <AuthShell hero={hero} padding={24}>
        <Slot />
      </AuthShell>
    </>
  );
}
