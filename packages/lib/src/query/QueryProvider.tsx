import React, { useState, useEffect, useMemo } from "react";
import { AppState, type AppStateStatus, Platform } from "react-native";
import {
  QueryClient,
  QueryClientProvider,
  focusManager,
  useIsRestoring,
} from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { setupOnlineManager } from "./onlineManager";
import {
  createDefaultQueryClient,
  resolveIsMockMode,
  type QueryClientConfigOptions,
} from "./queryClient";
import {
  createEatzyQueryPersister,
  shouldDehydrateQuery,
  clearPersistedQueryCache,
  EATZY_CACHE_KEY,
  EATZY_CACHE_BUSTER,
  CACHE_MAX_AGE,
} from "./queryPersister";

export * from "./queryClient";
export * from "./queryPersister";
export { useIsRestoring };

function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== "web") {
    focusManager.setFocused(status === "active");
  }
}

export type QueryProviderProps = {
  children: React.ReactNode;
  client?: QueryClient;
  isMock?: boolean;
  buster?: string;
  onRestoreSuccess?: () => void;
};

export default function QueryProvider({
  children,
  client: customClient,
  isMock: explicitMock,
  // What was saved from the sample data is not shown as real, nor the other way round
  buster = `${EATZY_CACHE_BUSTER}-${resolveIsMockMode() ? "sample" : "live"}`,
  onRestoreSuccess,
}: QueryProviderProps) {
  const isMock = resolveIsMockMode(explicitMock);
  const [client] = useState(() => customClient ?? createDefaultQueryClient({ isMock }));

  const persister = useMemo(() => {
    // In mock mode, persistence is intentionally disabled so mock data doesn't pollute real disk cache
    if (isMock) {
      return null;
    }
    return createEatzyQueryPersister();
  }, [isMock]);

  useEffect(() => {
    // 1. Connect AppState to focusManager
    const subscription = AppState.addEventListener("change", onAppStateChange);

    // 2. Connect NetInfo to onlineManager (runs once, auto-resumes paused mutations on reconnect)
    setupOnlineManager(client);

    return () => {
      subscription.remove();
    };
  }, [client]);

  // When mock mode is active, bypass disk persistence and run standard in-memory QueryClientProvider
  if (isMock || !persister) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }

  return (
    <PersistQueryClientProvider
      client={client}
      persistOptions={{
        persister,
        maxAge: CACHE_MAX_AGE,
        buster,
        dehydrateOptions: {
          shouldDehydrateQuery,
          // Explicitly do NOT persist mutations to disk (functions/callbacks cannot be serialized)
          shouldDehydrateMutation: () => false,
        },
      }}
      onSuccess={() => {
        // When offline cache restoration from MMKV completes, resume any paused mutations
        client.resumePausedMutations();
        onRestoreSuccess?.();
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}

export { setupOnlineManager, isNetInfoOnline } from "./onlineManager";