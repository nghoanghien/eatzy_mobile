import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { authApi, setAccessToken } from "@repo/api";
import { sileo } from "@repo/app-ui";
import { getErrorMessage } from "@repo/lib";
import { useAuthStore } from "@repo/store";

export function useCustomerAuth() {
  const queryClient = useQueryClient();
  const setLogin = useAuthStore((s) => s.setLogin);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (email: string, password: string, onSuccess: () => void) => {
    setError(null);
    setIsLoading(true);
    try {
      const { data } = await authApi.login({ username: email.trim(), password });
      if (!data?.access_token || !data.user) throw new Error("The login data is not valid");
      // Nothing of the account before this one
      queryClient.clear();
      setAccessToken(data.access_token);
      setLogin(data.access_token, data.user);
      sileo.success({ title: "Logged in!", description: "Taking you to the home page..." });
      onSuccess();
    } catch (e) {
      const message = getErrorMessage(e);
      setError(message);
      sileo.error({ title: "Could not log in", description: message });
    } finally {
      setIsLoading(false);
    }
  };

  return { error, isLoading, handleLogin };
}
