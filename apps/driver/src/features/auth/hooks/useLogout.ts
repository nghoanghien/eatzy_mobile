import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi, setAccessToken } from "@repo/api";
import { useAuthStore } from "@repo/store";
import { useRouter } from "expo-router";

export const useLogout = () => {
  const queryClient = useQueryClient();
  const { clearAuth } = useAuthStore();
  const router = useRouter();

  const clearAndRedirect = () => {
    setAccessToken(null);
    clearAuth();
    queryClient.clear();
    router.replace("/(public)/login");
  };

  const mutation = useMutation({
    mutationFn: async () => {
      await authApi.logout();
    },
    onSuccess: clearAndRedirect,
    onError: (error: Error) => {
      console.error("Logout failed:", error);
      clearAndRedirect();
    },
  });

  return {
    handleLogout: () => mutation.mutate(),
    isLoading: mutation.isPending,
  };
};
