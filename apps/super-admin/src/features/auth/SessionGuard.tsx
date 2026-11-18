import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { authApi } from "@repo/api";
import { sileo } from "@repo/app-ui";
import { useAuthStore } from "@repo/store";

/** Sends the user to the sign in once the session is over: by then the HTTP layer has tried to renew it. */
export function SessionGuard() {
  const setUser = useAuthStore((s) => s.setUser);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const { data, isError } = useQuery({ queryKey: ["auth", "me"], queryFn: () => authApi.getAccount(), retry: 1 });

  useEffect(() => {
    const user = data?.data?.user;
    if (user) setUser(user);
  }, [data, setUser]);

  useEffect(() => {
    if (!isError) return;
    sileo.error({ title: "Phiên đăng nhập đã hết hạn", description: "Vui lòng đăng nhập lại." });
    clearAuth();
    router.replace("/login");
  }, [clearAuth, isError]);

  return null;
}
