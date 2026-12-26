import { setAppRole, setMockMode, setRefreshTokenHandler } from "@repo/api";
import { getEnv } from "@repo/config";
import { setGlobalErrorNotifier } from "@repo/lib";
import { secureStorage } from "@repo/store";
import { sileo } from "@/components/DynamicIslandToast";

/**
 * One-time API runtime wiring (call at module scope in the root layout):
 *  - tells the shared mock adapter which app is calling so it serves customer fixtures;
 *  - mirrors `EXPO_PUBLIC_ENABLE_MOCK` — set it to `false` to hit the real backend with no code change.
 *  - keeps the refresh token in SecureStore, so a login survives closing the app.
 */
export function configureApiRuntime(): void {
  setAppRole("customer");
  setMockMode(getEnv().EXPO_PUBLIC_ENABLE_MOCK);
  setRefreshTokenHandler({
    get: () => secureStorage.getRefreshToken(),
    set: (token) => secureStorage.setRefreshToken(token),
    clear: () => secureStorage.clearRefreshToken(),
  });
  // React Query / axios global errors surface through the app toast, not the shared sonner one
  setGlobalErrorNotifier((message: string) => sileo.error({ title: "Lỗi", description: message }));
}
