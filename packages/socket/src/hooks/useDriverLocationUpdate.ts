import { useEffect } from "react";
import { useSocket } from "../SocketProvider";
import { makePlaceSender, type DriverCoordinate } from "../placeSender";

/** Standing still, a driver is told again as often as on the web. */
const BEAT_MS = 20_000;

interface Positions {
  getState: () => { place: DriverCoordinate | null };
  subscribe: (listener: () => void) => () => void;
}

/**
 * Tells the server where the driver is, for the orders near them and for the customer who waits. It listens to the
 * positions themselves and not to a render: with the app in the background there are none, and timers stop as well.
 */
export function useDriverLocationUpdate(isOnline: boolean, positions: Positions) {
  const { connected, publish, wake } = useSocket();
  useEffect(() => {
    if (!isOnline) return;
    const send = makePlaceSender({ publish: (body) => publish("/app/driver/location", body), wake });
    const sendLatest = () => send(positions.getState().place);
    if (connected) sendLatest();
    const stop = positions.subscribe(sendLatest);
    const beat = setInterval(sendLatest, BEAT_MS);
    return () => {
      stop();
      clearInterval(beat);
    };
  }, [connected, isOnline, positions, publish, wake]);
}
