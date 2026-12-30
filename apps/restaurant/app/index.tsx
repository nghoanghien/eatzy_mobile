import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { Redirect, router } from "expo-router";
import { EmptyState, useSplashHold } from "@repo/app-ui";
import { CloudOff, Pressable, Text } from "@repo/ui";
import { useRestaurantSession } from "@/features/auth";
import { wasAtWork } from "@/features/auth/access";
import { firstPage } from "@/features/auth/application";
import { restoreSession } from "@/features/auth/restore";

/** Entry point: the splash stays on screen while the last session is restored. */
export default function Index() {
  const { status, user } = useRestaurantSession();
  const [page, setPage] = useState<Awaited<ReturnType<typeof firstPage>> | null>(null);
  const [state, setState] = useState<"checking" | "signed-out" | "offline">("checking");
  // Until the page it leads to has taken its place
  useSplashHold(state !== "offline" || status === "authenticated");

  const check = useCallback(() => {
    setState("checking");
    restoreSession().then(
      (isBack) => !isBack && setState("signed-out"),
      () => setState("offline"),
    );
  }, []);
  useEffect(check, [check]);

  const isSignedIn = status === "authenticated";
  const userId = user?.id;
  useEffect(() => {
    if (!isSignedIn) return;
    // Who had a store last time does not wait for the server
    if (wasAtWork(userId)) setPage("/orders");
    else void firstPage().then(setPage);
  }, [isSignedIn, userId]);

  if (isSignedIn && page) return <Redirect href={page} />;
  if (state === "signed-out") return <Redirect href="/login" />;
  return (
    <View className="flex-1 items-center justify-center bg-[#F7F7F7] px-6">
      {state === "checking" ? (
        <ActivityIndicator color="#78C841" />
      ) : (
        <>
          <EmptyState
            icon={CloudOff}
            title="Could not reach the server"
            description="Check your connection and try again."
            buttonText="Try again"
            onButtonPress={check}
          />
          <Pressable onPress={() => router.replace("/login")} hitSlop={12} className="mt-6 active:opacity-60">
            <Text className="text-sm font-bold text-gray-400">Log in again</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
