import React, { useMemo, useEffect } from "react";
import { Slot, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Image } from "expo-image";
import { CustomerAuthShell, HERO_IMAGES } from "../../src/features/auth";

export default function PublicLayout() {
  const pathname = usePathname();

  useEffect(() => {
    // Preload all 3 auth hero images into memory/disk cache to eliminate decode lag
    Image.prefetch(HERO_IMAGES.login);
    Image.prefetch(HERO_IMAGES.register);
    Image.prefetch(HERO_IMAGES.forgot);
  }, []);

  const heroImageUri = useMemo(() => {
    if (pathname.includes("register")) return HERO_IMAGES.register;
    if (pathname.includes("forgot")) return HERO_IMAGES.forgot;
    return HERO_IMAGES.login;
  }, [pathname]);

  return (
    <>
      <StatusBar style="light" translucent />
      <CustomerAuthShell heroImageUri={heroImageUri}>
        <Slot />
      </CustomerAuthShell>
    </>
  );
}
