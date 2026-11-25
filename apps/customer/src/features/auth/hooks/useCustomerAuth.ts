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
      if (!data?.access_token || !data.user) throw new Error("Dữ liệu đăng nhập không hợp lệ");
      // Nothing of the account before this one
      queryClient.clear();
      setAccessToken(data.access_token);
      setLogin(data.access_token, data.user);
      sileo.success({ title: "Đăng nhập thành công!", description: "Đang chuyển hướng về trang chủ..." });
      onSuccess();
    } catch (e) {
      const message = getErrorMessage(e);
      setError(message);
      sileo.error({ title: "Đăng nhập không thành công", description: message });
    } finally {
      setIsLoading(false);
    }
  };

  return { error, isLoading, handleLogin };
}
