import { useEffect } from "react";
import { useRouter } from "expo-router";
import { sileo } from "@/components/DynamicIslandToast";
import { useAuth } from "../hooks/useAuth";

/**
 * Mounted inside the protected group: if the profile query fails after the HTTP layer exhausted
 * its refresh attempts, the session is dead — tell the user and send them to the login screen.
 */
export function AuthInitializer() {
  const { isError, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isError && !isLoading) {
      sileo.error({
        title: "Phiên đăng nhập đã hết hạn",
        description: "Vui lòng đăng nhập lại. Đang điều hướng đến trang đăng nhập...",
      });
      router.replace("/login");
    }
  }, [isError, isLoading, router]);

  return null;
}
