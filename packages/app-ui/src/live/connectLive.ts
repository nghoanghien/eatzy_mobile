import { WS_CONFIG, getEnv } from "@repo/config";
import { SocketClient } from "@repo/socket";

/** Where the server keeps the live connection. */
export const getLiveUrl = () => `${getEnv().EXPO_PUBLIC_WS_URL.replace(/\/$/, "")}${WS_CONFIG.NATIVE_WS_PATH}`;

/** A live connection outside React, listening to these destinations. Returns what ends it. */
export function connectLive<Destination extends string>(
  token: string,
  destinations: readonly Destination[],
  onNews: (destination: Destination, payload: unknown) => void,
  onState: (state: "connected" | "disconnected") => void,
): () => void {
  const client = new SocketClient({
    url: getLiveUrl(),
    token,
    onConnect: () => onState("connected"),
    onDisconnect: () => onState("disconnected"),
  });
  for (const destination of destinations) client.subscribe(destination, (payload) => onNews(destination, payload));
  client.activate();
  return () => client.deactivate();
}
