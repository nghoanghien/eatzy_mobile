import React, { useEffect, useRef, useState } from "react";
import { SocketProvider } from "@repo/socket";
import { getAccessToken, isMockModeEnabled } from "@repo/api";
import { WS_CONFIG, getEnv } from "@repo/config";
import { sileo } from "@/components/DynamicIslandToast";
import { GlobalMessageSubscriber } from "./GlobalMessageSubscriber";

/**
 * Wraps the signed-in app with the shared STOMP `SocketProvider`, feeding it the current
 * in-memory access token. In mock mode it uses a `mock://` URL so no real socket is opened.
 */
export function SocketInitializer({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const isWarningShown = useRef(false);
  const mockActive = isMockModeEnabled();

  // The access token lives in module memory (not React state) — poll it so reconnects pick up refreshes
  useEffect(() => {
    setToken(getAccessToken());
    const interval = setInterval(() => {
      const current = getAccessToken();
      setToken((prev) => (prev !== current ? current : prev));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const baseUrl = getEnv().EXPO_PUBLIC_WS_URL.replace(/\/$/, "");
  const wsUrl = mockActive ? "mock://" : `${baseUrl}${WS_CONFIG.NATIVE_WS_PATH}`;

  return (
    <SocketProvider
      url={wsUrl}
      token={mockActive ? "mock_token" : token}
      onConnect={() => {
        if (mockActive) return;
        if (isWarningShown.current) {
          sileo.clear();
          isWarningShown.current = false;
          sileo.success({
            title: "Đã kết nối",
            description: "Hệ thống thời gian thực đã hoạt động trở lại.",
            duration: 3000,
          });
        }
      }}
      onDisconnect={() => {
        if (!mockActive && !isWarningShown.current) {
          sileo.warning({
            title: "Mất kết nối thời gian thực",
            description: "Đang thử kết nối lại...",
            duration: 0,
          });
          isWarningShown.current = true;
        }
      }}
      onStompError={(frame) => {
        if (!mockActive) console.error("STOMP Error:", frame);
      }}
    >
      {!mockActive && <GlobalMessageSubscriber />}
      {children}
    </SocketProvider>
  );
}
