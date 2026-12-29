import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { Redirect, type Href } from "expo-router";
import { restoreSession, tabTarget, useSplashHold } from "@repo/app-ui";
import { useAuthStore } from "@repo/store";
import { areasOf, isAdminAccount } from "@/features/auth/access";
import { firstPage } from "@/features/navigation/pages";

/** Entry point: the splash stays on screen while the last session is restored. */
export default function Index() {
  const [page, setPage] = useState<string | null>(null);
  // Until the page it leads to has taken its place
  useSplashHold(true);
  useEffect(() => {
    void restoreSession().then((isBack) => {
      const { user, clearAuth } = useAuthStore.getState();
      if (!isBack || !isAdminAccount(user)) {
        if (isBack) clearAuth();
        setPage("/login");
        return;
      }
      const first = firstPage(areasOf(user));
      tabTarget.set(first);
      setPage(`/${first}`);
    });
  }, []);

  if (!page) return <View className="flex-1 bg-[#0B0C0E]" />;
  return <Redirect href={page as Href} />;
}
