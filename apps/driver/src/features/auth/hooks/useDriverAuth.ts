import { useState } from "react";
import { useRouter } from "expo-router";
import { useAuthStore } from "@repo/store";
import { authApi } from "@repo/api";

export function useDriverAuth() {
  const router = useRouter();
  const { setLogin } = useAuthStore();
  const [email, setEmail] = useState("driver@eatzy.vn");
  const [password, setPassword] = useState("eatzy123");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const response = await authApi.login({ username: email, password });
      if (response && response.data) {
        setLogin(response.data.access_token, response.data.user, response.data.refresh_token);
        router.replace("/(protected)/home");
      } else {
        throw new Error("Dữ liệu đăng nhập không hợp lệ");
      }
    } catch (err: any) {
      setError(err?.message || "Đăng nhập đối tác tài xế không thành công!");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    email,
    setEmail,
    password,
    setPassword,
    error,
    isLoading,
    handleLogin,
  };
}
