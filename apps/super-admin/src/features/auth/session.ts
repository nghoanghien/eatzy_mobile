import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router, type Href } from "expo-router";
import { authApi, setAccessToken } from "@repo/api";
import { sileo, tabTarget, useAuthSheet } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";
import { useAuthStore } from "@repo/store";
import { firstPage } from "@/features/navigation/pages";
import { areasOf, isAdminAccount } from "./access";

export function useLogin() {
  const { goTo } = useAuthSheet();
  const queryClient = useQueryClient();
  const setLogin = useAuthStore((s) => s.setLogin);
  const { mutate, isPending, error } = useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const { data } = await authApi.login({ username: input.email.trim(), password: input.password });
      if (!data?.access_token || !data.user) throw new Error("The login data is not valid");
      if (!isAdminAccount(data.user)) {
        // The server has begun a session, which nobody would end otherwise
        setAccessToken(data.access_token);
        await authApi.logout().catch(() => {});
        setAccessToken(null);
        throw new Error("This app is only for the admins of Eatzy.");
      }
      return data;
    },
    onSuccess: ({ access_token, user }) => {
      // Nothing of the account before this one
      queryClient.clear();
      setAccessToken(access_token);
      setLogin(access_token, user);
      sileo.success({ title: "Logged in", description: `Welcome back, ${user.name}` });
      const first = firstPage(areasOf(user));
      tabTarget.set(first);
      goTo(`/${first}` as Href);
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
    try {
      await authApi.logout();
    } catch {
      // Signed out on this phone all the same
    }
    setAccessToken(null);
    clearAuth();
    queryClient.clear();
    router.replace("/login");
  };
}
