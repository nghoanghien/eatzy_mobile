import React, { useState, useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryProvider } from "@repo/lib";
import { setAppRole } from "@repo/api";
import { useAuthStore } from "@repo/store";
import { LoginScreen } from "./screens/LoginScreen";
import { OrdersScreen } from "./screens/OrdersScreen";

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const { user } = useAuthStore();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // Set active mobile app role to restaurant for mock adapter routing
    setAppRole("restaurant");
    setIsAuthenticated(!!user);
    setIsReady(true);
  }, [user]);

  if (!isReady) return null;

  return (
    <SafeAreaProvider>
      <QueryProvider>
        {isAuthenticated ? (
          <OrdersScreen onLogout={() => setIsAuthenticated(false)} />
        ) : (
          <LoginScreen onLoginSuccess={() => setIsAuthenticated(true)} />
        )}
      </QueryProvider>
    </SafeAreaProvider>
  );
}
