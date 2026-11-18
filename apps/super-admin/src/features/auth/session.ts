import { useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { authApi, isMockModeEnabled, refreshAuthSession, setAccessToken } from "@repo/api";
import { sileo, tabTarget } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";
import { useAuthStore } from "@repo/store";
import { FIRST_TAB } from "@/features/navigation/tabs";

/**
 * Signs the last user back in when the app starts. Only the profile is saved on the device; the access token is asked
 * for again with the refresh token. The sample data has no server, so the saved profile is enough there.
 */
export async function restoreSession(): Promise<boolean> {
  const { user, isAuthenticated, setLogin } = useAuthStore.getState();
  if (isAuthenticated) return true;
  if (!user) return false;
  try {
    const token = isMockModeEnabled() ? "mock_super_admin_session" : await refreshAuthSession();
    if (!token) return false;
    setLogin(token, user);
    return true;
  } catch {
    return false;
  }
}

export function useLogin() {
  const queryClient = useQueryClient();
  const setLogin = useAuthStore((s) => s.setLogin);
  const { mutate, isPending, error } = useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const { data } = await authApi.login({ username: input.email.trim(), password: input.password });
      if (!data?.access_token || !data.user) throw new Error("Dữ liệu đăng nhập không hợp lệ");
      return data;
    },
    onSuccess: ({ access_token, refresh_token, user }) => {
      // Nothing of the account before this one
      queryClient.clear();
      setAccessToken(access_token);
      setLogin(access_token, user, refresh_token);
      sileo.success({ title: "Đăng nhập thành công", description: `Xin chào ${user.name}` });
      tabTarget.set(FIRST_TAB);
      router.replace("/dashboard");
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
    tabTarget.set(FIRST_TAB);
    router.replace("/login");
  };
}
