import { useEffect, useRef } from "react";
import { isMockModeEnabled } from "@repo/api";
import { nativeLiveOrder } from "../../modules/live-order";
import { askPermission } from "./permission";

interface PushOptions {
  /** Tells the server the address of this phone. */
  register: (token: string) => Promise<unknown>;
  /** Asks for the notifications right away, and not only with the first order. */
  isAskedAtOnce?: boolean;
  /** Of the chats. */
  areMessagesWanted?: boolean;
}

/**
 * News also while the app is closed, for as long as somebody is signed in: mount it only then. The server is told again
 * at every start, as it forgets phones that it has not heard of for long.
 */
export function usePush({ register, isAskedAtOnce = false, areMessagesWanted = true }: PushOptions) {
  const latest = useRef(register);
  latest.current = register;
  useEffect(() => {
    if (!nativeLiveOrder?.startPush || isMockModeEnabled()) return;
    const phone = nativeLiveOrder;
    // Without a connection it is told at the next start
    const tell = (token: string | null) => void (token && latest.current(token).catch(() => {}));
    const listener = phone.addListener("onPushToken", ({ token }) => tell(token));
    phone.startPush!().then(
      (token) => {
        tell(token);
        if (token && isAskedAtOnce) void askPermission();
      },
      () => {},
    );
    return () => {
      listener.remove();
      phone.stopPush?.();
    };
  }, [isAskedAtOnce]);
  useEffect(() => nativeLiveOrder?.setPushChats?.(areMessagesWanted), [areMessagesWanted]);
}
