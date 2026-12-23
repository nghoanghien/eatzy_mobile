export type Destination = "/user/queue/orders" | "/user/queue/system";
export type ConnectionState =
  "idle" | "connecting" | "connected" | "disconnected" | "unavailable";
export type ConnectEvents = (
  token: string,
  event: (destination: Destination, payload: unknown) => void,
  state: (state: ConnectionState) => void,
) => () => void;

// No token in snapshots, logs, UI state or persistent storage. Real transport
// stays unavailable until native STOMP/SockJS integration is verified.
export class RestaurantEvents {
  private token: string | null = null;
  private active = true;
  private generation = 0;
  private stop?: () => void;
  private state: ConnectionState = "idle";
  private listeners = new Map<Destination, Set<(payload: unknown) => void>>();
  private states = new Set<() => void>();
  constructor(private readonly connect?: ConnectEvents) {}
  getSnapshot = () => this.state;
  subscribeState = (listener: () => void) => {
    this.states.add(listener);
    return () => {
      this.states.delete(listener);
    };
  };
  private publish(state: ConnectionState) {
    if (state !== this.state) {
      this.state = state;
      this.states.forEach((listener) => listener());
    }
  }
  setCredentials = (token: string | null) => {
    if (this.token === token) return;
    this.token = token;
    this.restart();
  };
  setActive(active: boolean) {
    if (active !== this.active) {
      this.active = active;
      this.restart();
    }
  }
  private restart() {
    const generation = ++this.generation;
    this.stop?.();
    this.stop = undefined;
    if (!this.token || !this.active) {
      this.publish("idle");
      return;
    }
    if (!this.connect) {
      this.publish("unavailable");
      return;
    }
    this.publish("connecting");
    try {
      this.stop = this.connect(
        this.token,
        (destination, payload) => {
          if (generation !== this.generation || this.state !== "connected")
            return;
          this.listeners.get(destination)?.forEach((listener) => {
            try {
              listener(payload);
            } catch {
              /* A subscriber cannot interrupt other listeners or the HTTP writer. */
            }
          });
        },
        (state) => {
          if (generation === this.generation) this.publish(state);
        },
      );
    } catch {
      if (generation === this.generation) this.publish("disconnected");
    }
  }
  subscribe(
    destination: Destination,
    listener: (payload: unknown) => void,
  ): () => void {
    let listeners = this.listeners.get(destination);
    if (!listeners) {
      listeners = new Set();
      this.listeners.set(destination, listeners);
    }
    const entry = (payload: unknown) => listener(payload);
    listeners.add(entry);
    return () => {
      listeners!.delete(entry);
      if (!listeners!.size) this.listeners.delete(destination);
    };
  }
}
