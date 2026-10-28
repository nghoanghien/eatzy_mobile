import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { SocketClient } from "./socket-client";
import type { IFrame, IMessage } from "@stomp/stompjs";

export interface SocketContextType {
  connected: boolean;
  subscribe: <T = any>(destination: string, callback: (data: T) => void) => void;
  unsubscribe: (destination: string) => void;
  publish: (destination: string, body: any) => void;
}

const SocketContext = createContext<SocketContextType | null>(null);

/**
 * Global Socket Provider for React Native / Expo.
 * Manages native STOMP connection lifecycle and responds to AppState changes (foreground/background).
 */
export function SocketProvider({
  children,
  url,
  token,
  onConnect,
  onDisconnect,
  onStompError,
}: {
  children: React.ReactNode;
  url: string;
  token?: string | null;
  onConnect?: (frame: IFrame) => void;
  onDisconnect?: () => void;
  onStompError?: (frame: IFrame) => void;
}) {
  const [connected, setConnected] = useState(false);
  const clientRef = useRef<SocketClient | null>(null);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    // Only connect if url and token are valid and not in mock mode
    if (!url || !token || url.startsWith("mock:")) {
      if (clientRef.current) {
        clientRef.current.deactivate();
        clientRef.current = null;
      }
      setConnected(url?.startsWith("mock:") ? true : false);
      return;
    }

    const client = new SocketClient({
      url,
      token,
      onConnect: (frame) => {
        setConnected(true);
        console.info("🔌 [STOMP Native] WebSocket Connected");
        onConnect?.(frame);
      },
      onDisconnect: () => {
        setConnected(false);
        console.warn("🔌 [STOMP Native] WebSocket Disconnected");
        onDisconnect?.();
      },
      onStompError: (frame) => {
        setConnected(false);
        console.error("❌ [STOMP Native] WebSocket Error:", frame);
        onStompError?.(frame);
      },
    });

    clientRef.current = client;
    client.activate();

    // AppState lifecycle listener: reconnect on foreground if connection dropped
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        if (clientRef.current && !clientRef.current.connected) {
          console.info("📱 App resumed to foreground. Reconnecting STOMP...");
          clientRef.current.activate();
        }
      }
      appState.current = nextAppState;
    });

    return () => {
      subscription.remove();
      client.deactivate();
      clientRef.current = null;
    };
  }, [url, token]);

  const value: SocketContextType = React.useMemo(
    () => ({
      connected,
      subscribe: (destination, callback) => {
        if (clientRef.current) {
          clientRef.current.subscribe(destination, (message: IMessage) => {
            try {
              const data = JSON.parse(message.body);
              callback(data);
            } catch (e) {
              console.error("Error parsing STOMP message body:", e);
              callback(message.body as any);
            }
          });
        }
      },
      unsubscribe: (destination) => {
        if (clientRef.current) {
          clientRef.current.unsubscribe(destination);
        }
      },
      publish: (destination, body) => {
        if (clientRef.current && clientRef.current.connected) {
          clientRef.current.publish(destination, body);
        }
      },
    }),
    [connected]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

/**
 * Socket utility hook for consuming components.
 */
export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}
