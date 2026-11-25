export interface DriverCoordinate {
  latitude: number;
  longitude: number;
}

/** The server skips what comes sooner than two seconds after the one before. */
const GAP_MS = 5_000;

interface PlaceSenderOptions {
  /** `false` when there is no connection. */
  publish: (body: DriverCoordinate & { timestamp: string }) => boolean;
  /** Asked for when there is no connection. */
  wake: () => void;
  now?: () => number;
}

/** Sends the position of the driver, but not more often than the server wants it. */
export function makePlaceSender({ publish, wake, now = Date.now }: PlaceSenderOptions) {
  let sentAt = -Infinity;
  return (place: DriverCoordinate | null | undefined) => {
    if (!place || now() - sentAt < GAP_MS) return;
    const { latitude, longitude } = place;
    if (publish({ latitude, longitude, timestamp: new Date(now()).toISOString() })) sentAt = now();
    else wake();
  };
}
