import { useEffect, useRef, useState } from "react";
import { useRouter } from "expo-router";
import { getErrorMessage } from "@repo/lib";
import { toast } from "@repo/ui";
import {
  restaurantApi,
  restaurantSession,
} from "../../../services/restaurant-api";

export function useRestaurantAuth() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleLogin = async (
    customEmail = email,
    customPassword = password,
    onSuccess?: () => void,
  ): Promise<boolean> => {
    if (busy.current) return false;
    const username = customEmail.trim();
    if (!username || !customPassword) {
      setError("Vui lòng nhập email và mật khẩu.");
      return false;
    }
    busy.current = true;
    setIsLoading(true);
    setError(null);
    const pending = restaurantApi.auth.login({
      username,
      password: customPassword,
    });
    const epoch = restaurantSession.getSnapshot().epoch;
    try {
      await pending;
      if (!mounted.current || restaurantSession.getSnapshot().epoch !== epoch)
        return false;
      toast.success("Đăng nhập nhà hàng thành công!");
      if (onSuccess) onSuccess();
      else router.replace("/orders");
      return true;
    } catch (failure) {
      if (
        mounted.current &&
        restaurantSession.getSnapshot().epoch === epoch &&
        !(failure instanceof Error && failure.name === "CanceledError")
      )
        setError(getErrorMessage(failure));
      return false;
    } finally {
      busy.current = false;
      if (mounted.current) setIsLoading(false);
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
