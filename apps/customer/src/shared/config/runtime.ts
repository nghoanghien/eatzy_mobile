import { setAppRole, setMockMode } from "@repo/api";
import { getEnv } from "@repo/config";

/**
 * One-time API runtime wiring (call at module scope in the root layout):
 *  - tells the shared mock adapter which app is calling so it serves customer fixtures;
 *  - mirrors `EXPO_PUBLIC_ENABLE_MOCK` — set it to `false` to hit the real backend with no code change.
 */
export function configureApiRuntime(): void {
  setAppRole("customer");
  setMockMode(getEnv().EXPO_PUBLIC_ENABLE_MOCK);
}
