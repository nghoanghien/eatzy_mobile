import React, { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import {
  getAccessToken,
  isAccessTokenStale,
  isMockModeEnabled,
  onAccessToken,
  refreshAuthSession,
  sampleSocket,
} from "@repo/api";
import { SocketProvider, useSocket } from "@repo/socket";
import { sileo } from "../toast/sileo";
import { getLiveUrl } from "./connectLive";

const WORDS = {
  lost: "Live updates are paused",
  trying: "Trying to connect again...",
  back: "Connected",
  works: "Live updates are back.",
};
/** A change of network is over by then, and needs no notice. */
const PATIENCE_MS = 6000;
/** Later than this, the timer stood still: the app was in the background. */
const LATE_MS = 1500;

interface LiveSocketProps {
  children: ReactNode;
}

/** The live connection of whoever is signed in. It follows the access token; the sample data needs no server. */
export function LiveSocket({ children }: LiveSocketProps) {
  const token = useSyncExternalStore(onAccessToken, getAccessToken);
  const isMock = isMockModeEnabled();
  const url = isMock ? "mock://" : getLiveUrl();
  return (
    <SocketProvider url={url} sample={isMock ? sampleSocket : undefined} token={token}>
      {isMock ? null : <ConnectionNotice />}
      {children}
    </SocketProvider>
  );
}

function ConnectionNotice() {
  const { connected } = useSocket();
  const hasConnected = useRef(false);
  const isTold = useRef(false);
  useEffect(() => {
    if (connected) {
      hasConnected.current = true;
      if (!isTold.current) return;
      isTold.current = false;
      sileo.success({ title: WORDS.back, description: WORDS.works, duration: 3000 });
      return;
    }
    if (!hasConnected.current) return;
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      const start = Date.now();
      timer = setTimeout(() => {
        // Just back in front, and about to connect again by itself
        if (Date.now() - start > PATIENCE_MS + LATE_MS) return wait();
        isTold.current = true;
        // The server only looks at the token when it connects. Each renewal replaces the refresh cookie, so not without need
        if (isAccessTokenStale()) void refreshAuthSession().catch(() => {});
        sileo.warning({ title: WORDS.lost, description: WORDS.trying, duration: 5000 });
      }, PATIENCE_MS);
    };
    wait();
    return () => clearTimeout(timer);
  }, [connected]);
  return null;
}
