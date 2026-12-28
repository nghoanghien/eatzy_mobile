import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { authApi, setAccessToken } from "@repo/api";
import { sileo, tabTarget } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";
import { useAuthStore, useDriverStore } from "@repo/store";
import { FIRST_TAB } from "@/features/navigation/tabs";
import { leaveDuty } from "@/features/online/leaveDuty";

export function useLogin() {
  const queryClient = useQueryClient();
  const setLogin = useAuthStore((s) => s.setLogin);
  const { mutate, isPending, error } = useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const { data } = await authApi.login({ username: input.email.trim(), password: input.password });
      if (!data?.access_token || !data.user) throw new Error("The login data is not valid");
      return data;
    },
    onSuccess: ({ access_token, user }) => {
      // Nothing of the account before this one
      queryClient.clear();
      setAccessToken(access_token);
      setLogin(access_token, user);
      sileo.success({ title: "Logged in", description: `Welcome back, ${user.name}` });
      tabTarget.set(FIRST_TAB);
      router.replace("/home");
    },
    // Shown in the form
    meta: { skipGlobalError: true },
  });
  return { login: mutate, isLoading: isPending, error: error ? getErrorMessage(error) : null };
}

export function useLogout() {
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((s) => s.clearAuth);
  return async () => {
    await leaveDuty(useDriverStore.getState().isOnline);
    try {
      await authApi.logout();
    } catch {
      // Signed out on this phone all the same
    }
    setAccessToken(null);
    clearAuth();
    queryClient.clear();
    tabTarget.set(FIRST_TAB);
    router.replace("/login");
  };
}
