import { useState } from "react";
import { useRouter } from "expo-router";
import { useAuthStore } from "@repo/store";
import { authApi } from "@repo/api";

export function useRestaurantAuth() {
  const router = useRouter();
  const { setLogin } = useAuthStore();
  const [email, setEmail] = useState("restaurant@eatzy.vn");
  const [password, setPassword] = useState("eatzy123");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const response = await authApi.login({ username: email, password });
      if (response && response.data) {
        setLogin(response.data.access_token, response.data.user);
        router.replace("/(protected)/orders");
      } else {
        throw new Error("Dữ liệu đăng nhập không hợp lệ");
      }
    } catch (err: any) {
      setError(err?.message || "Đăng nhập đối tác nhà hàng không thành công!");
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
