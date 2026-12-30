import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { authApi, setAccessToken } from "@repo/api";
import { sileo, tabTarget, useAuthSheet } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";
import { useAuthStore, useDriverStore } from "@repo/store";
import { FIRST_TAB } from "@/features/navigation/tabs";
import { leaveDuty } from "@/features/online/leaveDuty";
import { clearDraft } from "@/features/register/draftStore";
import { firstPage } from "./application";

/** Signs in and stays where it is. */
export async function signIn(input: { email: string; password: string }) {
  const { data } = await authApi.login({ username: input.email.trim(), password: input.password });
  if (!data?.access_token || !data.user) throw new Error("The login data is not valid");
  setAccessToken(data.access_token);
  useAuthStore.getState().setLogin(data.access_token, data.user);
  return data.user;
}

export async function signOut() {
  try {
    await authApi.logout();
  } catch {
    // Signed out on this phone all the same
  }
  setAccessToken(null);
  clearDraft();
  useAuthStore.getState().clearAuth();
}

export function useLogin() {
  const { goTo } = useAuthSheet();
  const queryClient = useQueryClient();
  const { mutate, isPending, error } = useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      // Nothing of the account before this one
      queryClient.clear();
      const user = await signIn(input);
      return { user, page: await firstPage() };
    },
    onSuccess: ({ user, page }) => {
      sileo.success({ title: "Logged in", description: `Welcome back, ${user.name}` });
      tabTarget.set(FIRST_TAB);
      goTo(page);
    },
    // Shown in the form
    meta: { skipGlobalError: true },
  });
  return { login: mutate, isLoading: isPending, error: error ? getErrorMessage(error) : null };
}

export function useLogout() {
  const queryClient = useQueryClient();
  return async () => {
    await leaveDuty(useDriverStore.getState().isOnline);
    await signOut();
    queryClient.clear();
    tabTarget.set(FIRST_TAB);
    router.replace("/login");
  };
}
