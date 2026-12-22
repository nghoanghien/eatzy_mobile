import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { SocketClient } from "./socket-client";

export interface SocketContextType {
  connected: boolean;
  /** Returns what stops listening. */
  subscribe: <T = any>(destination: string, callback: (data: T) => void) => () => void;
  /** `false` when there is no connection to send it over. */
  publish: (destination: string, body: unknown) => boolean;
  /** Connects again without waiting, if there is no connection. */
  wake: () => void;
}

const SocketContext = createContext<SocketContextType | null>(null);
const nothing = () => {};

/** Answers in place of a server. It has to stay the same. */
type Sample = {
  subscribe: (destination: string, callback: (data: unknown) => void) => () => void;
  publish: (destination: string, body: unknown) => boolean;
};

interface SocketProviderProps {
  children: React.ReactNode;
  /** An address that starts with `mock:` counts as connected, and `sample` answers. */
  url: string;
  sample?: Sample;
  token?: string | null;
}

/** The live connection of the app: there while somebody is signed in, and back as soon as the app is in front again. */
export function SocketProvider({ children, url, sample, token }: SocketProviderProps) {
  const isMock = url.startsWith("mock:");
  const [isOpen, setIsOpen] = useState(false);
  const clientRef = useRef<SocketClient | null>(null);

  // Before the effects of the screens below, which subscribe in the same pass
  const key = isMock || !url || !token ? null : `${url} ${token}`;
  const keyRef = useRef<string | null>(null);
  if (keyRef.current !== key) {
    keyRef.current = key;
    clientRef.current?.deactivate();
    clientRef.current = key
      ? new SocketClient({ url, token, onConnect: () => setIsOpen(true), onDisconnect: () => setIsOpen(false) })
      : null;
  }

  useEffect(() => {
    const client = clientRef.current;
    if (!client) return;
    client.activate();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active" && !client.connected) client.activate();
    });
    return () => {
      listener.remove();
      client.deactivate();
      setIsOpen(false);
    };
  }, [key]);

  const connected = isMock || isOpen;
  const value = useMemo<SocketContextType>(
    () => ({
      connected,
      subscribe: (destination, callback) =>
        (isMock ? sample : clientRef.current)?.subscribe(destination, callback as (data: unknown) => void) ?? nothing,
      publish: (destination, body) =>
        isMock
          ? (sample?.publish(destination, body) ?? true)
          : (clientRef.current?.publish(destination, body) ?? false),
      wake: () => clientRef.current?.wake(),
    }),
    [connected, isMock, sample],
  );
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) throw new Error("useSocket must be used within a SocketProvider");
  return context;
}
