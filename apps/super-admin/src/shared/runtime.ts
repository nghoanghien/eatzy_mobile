import { setAppRole, setMockMode, setRefreshTokenHandler } from "@repo/api";
import { sileo } from "@repo/app-ui";
import { getEnv } from "@repo/config";
import { setErrorLanguage, setGlobalErrorNotifier } from "@repo/lib";
import { secureStorage } from "@repo/store";

/**
 * Call once at module scope in the root layout. `EXPO_PUBLIC_ENABLE_MOCK=false` is all it takes to go from the sample
 * data to the real backend.
 */
export function configureApiRuntime(): void {
  setAppRole("superAdmin");
  setMockMode(getEnv().EXPO_PUBLIC_ENABLE_MOCK);
  setRefreshTokenHandler({
    get: () => secureStorage.getRefreshToken(),
    set: (token) => secureStorage.setRefreshToken(token),
    clear: () => secureStorage.clearRefreshToken(),
  });
  setErrorLanguage("en");
  setGlobalErrorNotifier((message) => sileo.error({ title: "That did not work", description: message }));
}
