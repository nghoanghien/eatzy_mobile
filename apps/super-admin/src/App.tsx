import React, { useState, useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryProvider } from "@repo/lib";
import { setAppRole } from "@repo/api";
import { useAuthStore } from "@repo/store";
import { LoginScreen } from "./screens/LoginScreen";
import { DashboardScreen } from "./screens/DashboardScreen";

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const { user } = useAuthStore();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Set active mobile app role to superAdmin for mock adapter routing
    setAppRole("superAdmin");
    setIsAuthenticated(!!user);
    setIsReady(true);
  }, [user]);

  if (!isReady) return null;

  return (
    <SafeAreaProvider>
      <QueryProvider>
        {isAuthenticated ? (
          <DashboardScreen onLogout={() => setIsAuthenticated(false)} />
        ) : (
          <LoginScreen onLoginSuccess={() => setIsAuthenticated(true)} />
        )}
      </QueryProvider>
    </SafeAreaProvider>
  );
}
