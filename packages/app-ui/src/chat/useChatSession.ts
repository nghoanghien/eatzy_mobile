import { useCallback, useEffect, useRef, useState } from "react";
import { chatApi, orderApi } from "@repo/api";
import { useOrderChat, type ChatMessageNotification } from "@repo/socket";
import type { ChatMessageDTO, OrderResponse } from "@repo/types";
import { playUiSound } from "@repo/ui";
import type { LocalMessage } from "./ChatBubble";
import { markChatAsRead, noteLastMessage } from "./feed";
import { chatHost } from "./host";
import { useChatTyping } from "./useChatTyping";

/** The server sends back what was said here; a message at about the same time with the same words is that one. */
const ECHO_MS = 3000;

let count = 0;
const newId = (kind: string) => `${kind}-${++count}`;

const toLocal = (message: ChatMessageDTO | ChatMessageNotification, id: string): LocalMessage => {
  const isMe = message.senderType === chatHost().role;
  return {
    id,
    senderId: isMe ? "me" : "partner",
    text: message.message,
    timestamp: message.timestamp || new Date().toISOString(),
    isMe,
  };
};

/** One open conversation: what was said before, what comes in, and what is sent. */
export function useChatSession(orderId: number | null) {
  const [messages, setMessages] = useState<LocalMessage[]>([]);
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!orderId) {
      setIsLoading(false);
      return;
    }
    let isCurrent = true;
    setIsLoading(true);
    setIsError(false);
    // Only for the card in the header: the chat works without it
    orderApi
      .getOrderById(orderId)
      .then(({ data }) => {
        if (isCurrent && data) setOrder(data);
      })
      .catch(() => {});
    chatApi
      .getOrderChatHistory(orderId)
      .then(({ data }) => {
        if (!isCurrent) return;
        setMessages((data ?? []).map((message, i) => toLocal(message, `${message.timestamp ?? ""}-${i}`)));
        markChatAsRead(orderId);
      })
      .catch(() => {
        if (isCurrent) setIsError(true);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [orderId, attempt]);

  const onReceived = useCallback(
    (received: ChatMessageNotification) => {
      const message = toLocal(received, newId("socket"));
      setMessages((now) => {
        const at = new Date(message.timestamp).getTime();
        const isEcho = now.some(
          (m) =>
            m.isMe === message.isMe &&
            m.text === message.text &&
            Math.abs(new Date(m.timestamp).getTime() - at) < ECHO_MS,
        );
        return isEcho ? now : [...now, message];
      });
      if (message.isMe || !orderId) return;
      playUiSound("received");
      markChatAsRead(orderId);
    },
    [orderId],
  );
  const chat = useOrderChat(orderId, onReceived);

  // What was said while the connection was gone never comes in by itself
  const { connected } = chat;
  const wasConnected = useRef<boolean | null>(null);
  useEffect(() => {
    const isBack = wasConnected.current === false && connected;
    if (connected || wasConnected.current !== null) wasConnected.current = connected;
    if (!isBack || !orderId) return;
    let isCurrent = true;
    chatApi
      .getOrderChatHistory(orderId)
      .then(({ data }) => {
        if (!isCurrent || !data) return;
        const history = data.map((message, i) => toLocal(message, `${message.timestamp ?? ""}-${i}`));
        setMessages((now) => [...history, ...now.filter((m) => m.status === "failed" || m.status === "sending")]);
      })
      .catch(() => {});
    return () => {
      isCurrent = false;
    };
  }, [connected, orderId]);
  const { partnerIsTyping, handleUserTyping } = useChatTyping(orderId);

  const { sendMessage: send } = chat;
  const sendMessage = useCallback(
    (text: string) => {
      if (!text.trim() || !orderId) return;
      playUiSound("sent");
      const id = newId("sent");
      const timestamp = new Date().toISOString();
      const setStatus = (status: LocalMessage["status"]) =>
        setMessages((now) => now.map((m) => (m.id === id ? { ...m, status } : m)));
      setMessages((now) => [...now, { id, text, senderId: "me", isMe: true, timestamp, status: "sending" }]);
      if (!send(text)) return setStatus("failed");
      noteLastMessage(orderId, text, timestamp);
      setTimeout(() => setStatus("sent"), 300);
    },
    [orderId, send],
  );

  return {
    messages,
    order,
    isLoading,
    isError,
    sendMessage,
    handleUserTyping,
    partnerIsTyping,
    refetch: useCallback(() => setAttempt((n) => n + 1), []),
  };
}
