import { useRef, useCallback } from "react";
import { AlertSound } from "@repo/lib/audio";

export interface MessageLike {
  id?: string | number;
  senderId?: string | number;
  senderType?: "DRIVER" | "CUSTOMER" | string;
  timestamp?: string | number;
}

/**
 * Pure helper function to determine if incoming chat message qualifies for alert chime.
 * Suppresses chime for own messages and duplicate deliveries.
 */
export function shouldPlayMessageSound(
  message: MessageLike | null | undefined,
  currentUserId?: string | number,
  seenIds: Set<string | number> = new Set()
): boolean {
  if (!message) return false;

  // Suppress sound if message is sent by current user
  if (currentUserId !== undefined && message.senderId === currentUserId) {
    return false;
  }

  // Deduplicate if message has an ID or unique timestamp
  const key = message.id ?? message.timestamp;
  if (key !== undefined && seenIds.has(key)) {
    return false;
  }

  return true;
}

export interface UseMessageSoundOptions {
  currentUserId?: string | number;
  /**
   * Optional custom validator to check if message was sent by the local user
   */
  isOwnMessage?: (message: MessageLike) => boolean;
}

/**
 * Hook for Chat screens (Customer / Driver).
 * Plays a subtle "pop" chime upon receiving a new incoming message from the other party.
 */
export function useMessageSound(options: UseMessageSoundOptions = {}) {
  const { currentUserId, isOwnMessage } = options;
  const seenMessageIdsRef = useRef<Set<string | number>>(new Set());

  const onMessageReceived = useCallback(
    (message: MessageLike) => {
      if (isOwnMessage?.(message)) {
        return;
      }

      if (shouldPlayMessageSound(message, currentUserId, seenMessageIdsRef.current)) {
        const key = message.id ?? message.timestamp;
        if (key !== undefined) {
          seenMessageIdsRef.current.add(key);
        }
        AlertSound.play("message");
      }
    },
    [currentUserId, isOwnMessage]
  );

  return {
    onMessageReceived,
    playMessageSound: () => AlertSound.play("message"),
  };
}
