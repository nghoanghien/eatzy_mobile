import {
  QueryClient,
  QueryCache,
  MutationCache,
  type NetworkMode,
  type Mutation,
  type Query,
} from "@tanstack/react-query";
import { CACHE_MAX_AGE, CACHE_STALE_TIME } from "./queryPersister";
import { getErrorMessage } from "../errors/getErrorMessage";

/**
 * Eatzy TanStack Query metadata extensions
 */
export interface EatzyQueryMeta extends Record<string, unknown> {
  /**
   * If true, suppresses automatic global error toast notification for this query or mutation.
   * Useful when the screen has an inline error banner or custom error handler.
   */
  skipGlobalError?: boolean;
  /**
   * Custom user-facing error message override to show in toast instead of auto-detected error.
   */
  errorMessage?: string;
  /**
   * For queries only: set to true if the query was triggered by direct user action (e.g. pull-to-refresh, button click)
   * so that failures will trigger a toast. By default, background queries never trigger toasts.
   */
  isUserInitiated?: boolean;
}

export type GlobalErrorNotifier = (message: string) => void;

let globalErrorNotifier: GlobalErrorNotifier = (message: string) => {
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    console.warn("[Global Query Error]", message);
  }
};

/**
 * Register a global toast error dispatcher (typically `notify.error` from `@repo/ui`).
 * Decouples `@repo/lib` from `@repo/ui` to prevent circular dependencies.
 */
export function setGlobalErrorNotifier(notifier: GlobalErrorNotifier): void {
  globalErrorNotifier = notifier;
}

/**
 * Reset global error notifier (useful in unit tests).
 */
export function resetGlobalErrorNotifier(): void {
  globalErrorNotifier = (message: string) => {
    if (typeof __DEV__ !== "undefined" && __DEV__) {
      console.warn("[Global Query Error]", message);
    }
  };
}

/**
 * Pure handler that evaluates whether an error should trigger a global toast.
 */
export function handleGlobalQueryError(
  error: unknown,
  meta?: EatzyQueryMeta,
  options?: { isQuery?: boolean; isPaused?: boolean }
): boolean {
  // 1. Explicit opt-out via meta: { skipGlobalError: true }
  if (meta?.skipGlobalError) {
    return false;
  }

  // 2. Ignore canceled requests
  const err = error as Record<string, any> | undefined;
  if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
    return false;
  }

  // 3. For queries: background queries (auto-refetch, interval, focus) never toast.
  // Only explicitly user-initiated queries (pull-to-refresh) toast.
  if (options?.isQuery && !meta?.isUserInitiated) {
    return false;
  }

  // 4. For paused mutations (e.g. offline queue waiting for network reconnect), do not toast error
  if (options?.isPaused) {
    return false;
  }

  // 5. Compute user message
  const message = meta?.errorMessage || getErrorMessage(error);
  if (!message) {
    return false;
  }

  // 6. Notify through registered global error notifier
  globalErrorNotifier(message);
  return true;
}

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
    queryCache: new QueryCache({
      onError: (error: unknown, query: Query<unknown, unknown, unknown>) => {
        const meta = query.meta as EatzyQueryMeta | undefined;
        handleGlobalQueryError(error, meta, { isQuery: true });
      },
    }),
    mutationCache: new MutationCache({
      onError: (
        error: unknown,
        _variables: unknown,
        _context: unknown,
        mutation: Mutation<unknown, unknown, unknown, unknown>
      ) => {
        const meta = mutation.meta as EatzyQueryMeta | undefined;
        const isPaused = mutation.state.isPaused;
        handleGlobalQueryError(error, meta, { isQuery: false, isPaused });
      },
    }),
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
