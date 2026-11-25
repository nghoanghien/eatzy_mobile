import { Client, type IFrame, type StompSubscription } from "@stomp/stompjs";

export interface SocketConfig {
  url: string;
  token?: string | null;
  onConnect?: (frame: IFrame) => void;
  onDisconnect?: () => void;
  onStompError?: (frame: IFrame) => void;
}

type Listener = (data: unknown) => void;

/** Time for a connection to come about before it is tried once more. */
const WAKE_GAP_MS = 10_000;

/** The WebSocket address of a Spring STOMP endpoint: below `/ws` SockJS keeps the plain transport at `/ws/websocket`. */
export function resolveNativeBrokerURL(url: string): string {
  const wsUrl = url.replace(/^http(s?):\/\//i, "ws$1://").replace(/\/+$/, "");
  return wsUrl.endsWith("/ws") ? `${wsUrl}/websocket` : wsUrl;
}

const parse = (body: string): unknown => {
  try {
    return JSON.parse(body);
  } catch {
    return body;
  }
};

/**
 * One connection for the whole app. Several screens may listen to the same destination: it is asked for once at the
 * server, stays until the last of them leaves, and comes back by itself after the connection was lost.
 */
export class SocketClient {
  private client: Client;
  private listeners = new Map<string, Set<Listener>>();
  private subscriptions = new Map<string, StompSubscription>();
  private wokenAt = 0;

  constructor({ url, token, onConnect, onDisconnect, onStompError }: SocketConfig) {
    this.client = new Client({
      brokerURL: resolveNativeBrokerURL(url),
      forceBinaryWSFrames: true,
      appendMissingNULLonIncoming: true,
      connectHeaders: token ? { Authorization: `Bearer ${token}` } : {},
      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: (frame) => {
        this.subscriptions.clear();
        for (const destination of this.listeners.keys()) this.open(destination);
        onConnect?.(frame);
      },
      // Also when the connection simply breaks, which is not a STOMP "disconnect"
      onWebSocketClose: () => {
        this.subscriptions.clear();
        onDisconnect?.();
      },
      onStompError,
    });
  }

  activate() {
    if (!this.client.active) this.client.activate();
  }

  deactivate() {
    this.subscriptions.clear();
    void this.client.deactivate();
  }

  /** Connects again at once. With the app in the background the timer that would do it does not run. */
  wake() {
    if (this.connected || Date.now() - this.wokenAt < WAKE_GAP_MS) return;
    this.wokenAt = Date.now();
    void this.client.deactivate({ force: true }).then(() => this.client.activate());
  }

  get connected(): boolean {
    return this.client.connected;
  }

  /** Returns what stops this listener. */
  subscribe(destination: string, listener: Listener): () => void {
    const listeners = this.listeners.get(destination) ?? new Set<Listener>();
    listeners.add(listener);
    this.listeners.set(destination, listeners);
    if (this.connected) this.open(destination);
    return () => {
      listeners.delete(listener);
      if (listeners.size > 0 || this.listeners.get(destination) !== listeners) return;
      this.listeners.delete(destination);
      const subscription = this.subscriptions.get(destination);
      this.subscriptions.delete(destination);
      if (this.connected) subscription?.unsubscribe();
    };
  }

  private open(destination: string) {
    if (this.subscriptions.has(destination)) return;
    const subscription = this.client.subscribe(destination, ({ body }) => {
      const data = parse(body);
      [...(this.listeners.get(destination) ?? [])].forEach((listener) => listener(data));
    });
    this.subscriptions.set(destination, subscription);
  }

  publish(destination: string, body: unknown): boolean {
    if (!this.connected) return false;
    this.client.publish({ destination, body: typeof body === "string" ? body : JSON.stringify(body) });
    return true;
  }
}
