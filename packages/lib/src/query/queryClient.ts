import { QueryClient, type NetworkMode } from "@tanstack/react-query";
import { CACHE_MAX_AGE, CACHE_STALE_TIME } from "./queryPersister";

/**
 * Check if mock mode is active to configure appropriate networkMode.
 * If mock is active, requests never hit a real backend, so offline shouldn't pause queries.
 */
export function resolveIsMockMode(explicitMock?: boolean): boolean {
  if (typeof explicitMock === "boolean") {
    return explicitMock;
  }
  try {
    // Dynamic import to avoid tight circular dependency with @repo/api
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const api = require("@repo/api");
    if (typeof api?.isMockModeEnabled === "function") {
      return api.isMockModeEnabled();
    }
  } catch {
    // ignore if @repo/api is not present in context
  }
  return (
    typeof process !== "undefined" &&
    (process.env?.EXPO_PUBLIC_ENABLE_MOCK === "true" || process.env?.EXPO_PUBLIC_ENABLE_MOCK === "1")
  );
}

export interface QueryClientConfigOptions {
  isMock?: boolean;
  networkMode?: NetworkMode;
  staleTime?: number;
  gcTime?: number;
}

export const createDefaultQueryClient = (options?: QueryClientConfigOptions) => {
  const isMock = resolveIsMockMode(options?.isMock);
  // When mock mode is enabled, set networkMode to 'always' so queries/mutations don't pause
  const defaultNetworkMode: NetworkMode = options?.networkMode ?? (isMock ? "always" : "online");

  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: options?.staleTime ?? CACHE_STALE_TIME, // 5 minutes
        gcTime: options?.gcTime ?? CACHE_MAX_AGE, // 24 hours (MUST be >= maxAge for proper offline restoration)
        retry: isMock ? 0 : 2,
        refetchOnWindowFocus: false, // In RN, AppState handles focus
        refetchOnReconnect: true,
        networkMode: defaultNetworkMode,
      },
      mutations: {
        networkMode: defaultNetworkMode,
      },
    },
  });
};
