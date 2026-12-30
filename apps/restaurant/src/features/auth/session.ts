import { useRef, useState } from "react";
import { router } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { sileo, tabTarget, useAuthSheet } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";
import { FIRST_TAB } from "@/features/navigation/tabs";
import { logoutAtEpoch } from "@/features/profile/logout";
import { restaurantApi, restaurantSession } from "@/services/restaurant-api";
import { accessQuery } from "./access";

export function useLogin() {
  const { goTo } = useAuthSheet();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isBusy = useRef(false);
  const client = useQueryClient();

  const login = async ({ email, password }: { email: string; password: string }) => {
    if (isBusy.current) return;
    isBusy.current = true;
    setIsLoading(true);
    setError(null);
    try {
      await restaurantApi.auth.login({ username: email.trim(), password });
      const { epoch, status, user } = restaurantSession.getSnapshot();
      if (status !== "authenticated" || user?.role.name !== "RESTAURANT") {
        throw new Error("This account does not belong to a store.");
      }
      // The pages differ from one role to another. When this fails they ask again
      await client.prefetchQuery(accessQuery(epoch, user.id));
      sileo.success({ title: "Logged in", description: `Welcome back, ${user.name}` });
      tabTarget.set(FIRST_TAB);
      goTo("/orders");
    } catch (failure) {
      if (!(failure instanceof Error && failure.name === "CanceledError")) setError(getErrorMessage(failure));
    } finally {
      isBusy.current = false;
      setIsLoading(false);
    }
  };
  return { login, isLoading, error };
}

export function useLogout() {
  return async () => {
    try {
      await logoutAtEpoch(restaurantSession, restaurantSession.getSnapshot().epoch);
    } catch {
      // Signed out on this phone all the same
    }
    tabTarget.set(FIRST_TAB);
    router.replace("/login");
  };
}
