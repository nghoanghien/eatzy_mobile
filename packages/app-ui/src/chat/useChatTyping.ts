import { useCallback, useEffect, useRef, useState } from "react";
import { useSocket } from "@repo/socket";
import { chatHost } from "./host";

/** So long after the last key somebody is no longer typing. */
const PAUSE_MS = 2000;
/** The other side may leave without telling. */
const GIVE_UP_MS = 5000;

/** Tells the other side that a message is being written, and shows when they do. */
export function useChatTyping(orderId: number | null) {
  const { connected, subscribe, publish } = useSocket();
  const [partnerIsTyping, setPartnerIsTyping] = useState(false);
  const isTyping = useRef(false);
  const pause = useRef<ReturnType<typeof setTimeout>>();

  const tell = useCallback(
    (typing: boolean) => {
      isTyping.current = typing;
      if (connected && orderId) publish(`/app/typing/${orderId}`, { message: typing ? "TYPING" : "STOPPED" });
    },
    [connected, orderId, publish],
  );
  const handleUserTyping = useCallback(() => {
    if (!isTyping.current) tell(true);
    clearTimeout(pause.current);
    pause.current = setTimeout(() => tell(false), PAUSE_MS);
  }, [tell]);
  useEffect(() => () => clearTimeout(pause.current), []);

  useEffect(() => {
    if (!connected || !orderId) return;
    let giveUp: ReturnType<typeof setTimeout> | undefined;
    const release = subscribe<{ senderType?: string; message?: string }>(
      `/user/queue/chat/order/${orderId}/typing`,
      (data) => {
        if (!data?.senderType || data.senderType === chatHost().role) return;
        const typing = data.message === "TYPING";
        setPartnerIsTyping(typing);
        clearTimeout(giveUp);
        if (typing) giveUp = setTimeout(() => setPartnerIsTyping(false), GIVE_UP_MS);
      },
    );
    return () => {
      release();
      clearTimeout(giveUp);
      setPartnerIsTyping(false);
    };
  }, [connected, orderId, subscribe]);

  return { partnerIsTyping, handleUserTyping };
}
