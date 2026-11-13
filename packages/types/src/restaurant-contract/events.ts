export type Destination = "/user/queue/orders" | "/user/queue/system";
export type ConnectionState =
  "idle" | "connecting" | "connected" | "disconnected" | "unavailable";
export type ConnectEvents = (
  token: string,
  event: (destination: Destination, payload: unknown) => void,
  state: (state: ConnectionState) => void,
) => () => void;
