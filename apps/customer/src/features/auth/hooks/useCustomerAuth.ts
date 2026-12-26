import { useState } from "react";
import { router } from "expo-router";
import { useAuthStore } from "@repo/store";
import { authApi, setAccessToken } from "@repo/api";
import { sileo } from "@/components/DynamicIslandToast";

export function useCustomerAuth() {
  const { setLogin } = useAuthStore();
  const [email, setEmail] = useState("customer@eatzy.vn");
  const [password, setPassword] = useState("eatzy123");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (
    customEmail?: string,
    customPassword?: string,
    onSuccess?: () => void
  ): Promise<boolean> => {
    setError(null);
    setIsLoading(true);
    const targetEmail = (customEmail !== undefined ? customEmail : email).trim();
    const targetPassword = customPassword !== undefined ? customPassword : password;

    if (!targetEmail) {
      setError("Vui lòng nhập địa chỉ email");
      setIsLoading(false);
      return false;
    }
    if (!targetPassword) {
      setError("Vui lòng nhập mật khẩu");
      setIsLoading(false);
      return false;
    }

    try {
      const response = await authApi.login({ username: targetEmail, password: targetPassword });
      if (response && response.data) {
        setAccessToken(response.data.access_token);
        setLogin(response.data.access_token, response.data.user, response.data.refresh_token);
        sileo.success({
          title: "Đăng nhập thành công!",
          description: "Đang chuyển hướng về trang chủ...",
        });
        if (onSuccess) {
          onSuccess();
        } else {
          router.replace("/home");
        }
        return true;
      } else {
        throw new Error("Dữ liệu đăng nhập không hợp lệ");
      }
    } catch (err: unknown) {
      const apiErr = err as { response?: { data?: { message?: string } }; message?: string };
      const msg =
        apiErr?.response?.data?.message ||
        apiErr?.message ||
        "Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin!";
      setError(msg);
      sileo.error({ title: "Đăng nhập không thành công", description: msg });
      return false;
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
    setError,
    isLoading,
    handleLogin,
  };
}


