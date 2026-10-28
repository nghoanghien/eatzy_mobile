import React, { useState, useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryProvider } from "@repo/lib";
import { setAppRole } from "@repo/api";
import { useAuthStore } from "@repo/store";
import { LoginScreen } from "./screens/LoginScreen";
import { HomeScreen } from "./screens/HomeScreen";

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const { user } = useAuthStore();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Set active mobile app role to customer for mock adapter routing
    setAppRole("customer");
    setIsAuthenticated(!!user);
    setIsReady(true);
  }, [user]);

  if (!isReady) return null;

  return (
    <SafeAreaProvider>
      <QueryProvider>
        {isAuthenticated ? (
          <HomeScreen onLogout={() => setIsAuthenticated(false)} />
        ) : (
          <LoginScreen onLoginSuccess={() => setIsAuthenticated(true)} />
        )}
      </QueryProvider>
    </SafeAreaProvider>
  );
}
