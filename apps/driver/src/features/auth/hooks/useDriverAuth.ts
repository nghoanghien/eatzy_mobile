import { useState } from "react";
import { useRouter } from "expo-router";
import { useAuthStore } from "@repo/store";
import { authApi } from "@repo/api";
import { toast } from "@repo/ui";

export function useDriverAuth() {
  const router = useRouter();
  const { setLogin } = useAuthStore();
  const [email, setEmail] = useState("driver@eatzy.vn");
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
      setError("Vui lòng nhập mã tài xế hoặc email");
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
        setLogin(response.data.access_token, response.data.user, response.data.refresh_token);
        toast.success("Đăng nhập tài xế thành công!", {
          description: "Đang mở bảng điều khiển giao vận...",
        });
        if (onSuccess) {
          onSuccess();
        } else {
          router.replace("/(protected)/home");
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
        "Đăng nhập đối tác tài xế không thành công!";
      setError(msg);
      toast.error(msg);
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

export default useDriverAuth;
