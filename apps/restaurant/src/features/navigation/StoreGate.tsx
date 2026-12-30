import React, { type ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { router } from "expo-router";
import { EmptyState } from "@repo/app-ui";
import { CloudOff, Pressable, Text } from "@repo/ui";
import { useStoreAccess } from "@/features/auth/hooks/useStoreAccess";
import { useLogout } from "@/features/auth/session";

/** Nothing is shown before it is known what the person can do here. That is only new to the phone the first time. */
export function StoreGate({ children }: { children: ReactNode }) {
  const { isKnown, isError } = useStoreAccess();
  const logout = useLogout();
  if (isKnown) return children;
  return (
    <View className="flex-1 items-center justify-center bg-[#F7F7F7] px-6">
      {isError ? (
        <>
          <EmptyState
            icon={CloudOff}
            title="Could not open your store"
            description="Check your connection and try again."
            buttonText="Try again"
            // It may be that there is no store yet: the first page finds out
            onButtonPress={() => router.replace("/")}
          />
          <Pressable onPress={() => void logout()} hitSlop={12} className="mt-6 active:opacity-60">
            <Text className="text-sm font-bold text-gray-400">Log out</Text>
          </Pressable>
        </>
      ) : (
        <ActivityIndicator color="#78C841" />
      )}
    </View>
  );
}
