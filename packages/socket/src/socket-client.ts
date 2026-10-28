import { Client, IFrame, IMessage, StompSubscription } from "@stomp/stompjs";

export interface SocketConfig {
  url: string;
  token?: string | null;
  onConnect?: (frame: IFrame) => void;
  onDisconnect?: () => void;
  onStompError?: (frame: IFrame) => void;
}

/**
 * Normalizes HTTP/HTTPS URLs to native WS/WSS protocol
 * and resolves the native WebSocket transport path for Spring Boot STOMP.
 */
export function resolveNativeBrokerURL(url: string): string {
  let wsUrl = url.replace(/^http:\/\//i, "ws://").replace(/^https:\/\//i, "wss://");

  // If backend endpoint is `/ws` (withSockJS), the native transport path is `/ws/websocket`
  if (wsUrl.endsWith("/ws")) {
    wsUrl = `${wsUrl}/websocket`;
  }

  return wsUrl;
}

export class SocketClient {
  private client: Client;
  private subscriptions: Map<string, StompSubscription> = new Map();

  constructor(config: SocketConfig) {
    const { url, token } = config;
    const brokerURL = resolveNativeBrokerURL(url);

    this.client = new Client({
      brokerURL,
      forceBinaryWSFrames: true,
      appendMissingNULLonIncoming: true,
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: config.onConnect,
      onDisconnect: config.onDisconnect,
      onStompError: config.onStompError,
      debug:
        typeof process !== "undefined" && process.env?.EXPO_PUBLIC_SOCKET_DEBUG === "true"
          ? (msg) => console.log("[STOMP Debug]:", msg)
          : undefined,
    });
  }

  activate() {
    if (!this.client.active) {
      this.client.activate();
    }
  }

  deactivate() {
    if (this.client.active) {
      this.subscriptions.forEach((sub) => sub.unsubscribe());
      this.subscriptions.clear();
      this.client.deactivate();
    }
  }

  get connected(): boolean {
    return this.client.connected;
  }

  subscribe(destination: string, callback: (message: IMessage) => void): StompSubscription {
    const subscription = this.client.subscribe(destination, callback);
    this.subscriptions.set(destination, subscription);
    return subscription;
  }

  unsubscribe(destination: string) {
    const subscription = this.subscriptions.get(destination);
    if (subscription) {
      subscription.unsubscribe();
      this.subscriptions.delete(destination);
    }
  }

  publish(destination: string, body: any) {
    if (this.client.connected) {
      this.client.publish({
        destination,
        body: typeof body === "string" ? body : JSON.stringify(body),
      });
    } else {
      console.warn(`[STOMP] Client not connected. Failed to publish to ${destination}`);
    }
  }
}
