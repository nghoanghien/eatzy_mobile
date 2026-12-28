import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Redirect } from "expo-router";
import { restoreSession, useSplashHold } from "@repo/app-ui";

/** Entry point: the green splash stays on screen while the last session is restored. */
export default function Index() {
  const [isSignedIn, setIsSignedIn] = useState<boolean | null>(null);
  // Until the page it leads to has taken its place
  useSplashHold(true);

  useEffect(() => {
    void restoreSession().then((restored) => {
      if (__DEV__) console.log("[Index] Redirecting. isAuthenticated:", restored);
      setIsSignedIn(restored);
    });
  }, []);

  if (isSignedIn === null) return <View className="flex-1 bg-[#78C841]" />;
  return <Redirect href={isSignedIn ? "/home" : "/login"} />;
}
