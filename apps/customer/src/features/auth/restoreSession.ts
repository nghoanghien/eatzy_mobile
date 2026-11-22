import { isMockModeEnabled, refreshAuthSession } from "@repo/api";
import { useAuthStore } from "@repo/store";

/**
 * Signs the last user back in when the app starts.
 * Only the profile is saved on the device; the access token is asked for again with the refresh token
 * from SecureStore. Mock mode has no server, so the saved profile is enough there.
 */
export async function restoreSession(): Promise<boolean> {
  const { user, isAuthenticated, setLogin } = useAuthStore.getState();
  if (isAuthenticated) return true;
  if (!user) return false;

  try {
    const token = isMockModeEnabled() ? "mock_customer_session" : await refreshAuthSession();
    if (!token) return false;
    setLogin(token, user);
    return true;
  } catch {
    return false;
  }
}
