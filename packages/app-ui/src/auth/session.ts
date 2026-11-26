import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { authApi, isMockModeEnabled, onSessionEnd, refreshAuthSession } from "@repo/api";
import { useAuthStore } from "@repo/store";
import { sileo } from "../toast/sileo";

/** How long the splash waits for the server. */
const RESTORE_PATIENCE_MS = 8_000;

/**
 * Signs the last user back in when the app starts. Only the profile is saved on the device; the access token is asked
 * for again with the refresh cookie. The sample data has no server, so the saved profile is enough there.
 */
export async function restoreSession(): Promise<boolean> {
  const { user, isAuthenticated, setLogin } = useAuthStore.getState();
  if (isAuthenticated) return true;
  if (!user) return false;
  if (isMockModeEnabled()) {
    setLogin("sample_session", user);
    return true;
  }
  try {
    const token = await Promise.race([
      refreshAuthSession(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("The server is slow")), RESTORE_PATIENCE_MS)),
    ]);
    if (!token) return false;
    setLogin(token, user);
  } catch {
    // The server is slow or out of reach, which ends nothing: the requests of the screens wait for the same answer, or
    // ask again
    setLogin("", user);
  }
  return true;
}

interface SessionGuardProps {
  title: string;
  description: string;
}

/** Keeps the saved profile up to date, and sends the user to the login once the server no longer renews the session. */
export function SessionGuard({ title, description }: SessionGuardProps) {
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const { data } = useQuery({ queryKey: ["auth", "me"], queryFn: () => authApi.getAccount() });

  const user = data?.data?.user;
  useEffect(() => {
    if (user) setUser(user);
  }, [setUser, user]);

  useEffect(
    () =>
      onSessionEnd(() => {
        sileo.error({ title, description });
        clearAuth();
        router.replace("/login");
        queryClient.clear();
      }),
    [clearAuth, description, queryClient, title],
  );
  return null;
}
