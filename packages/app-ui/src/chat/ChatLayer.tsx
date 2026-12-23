import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Keyboard, StyleSheet, View } from "react-native";
import { Transition } from "@repo/ui";
import { useItemSheet } from "../hooks/useItemSheet";
import { MessageDetail } from "./MessageDetail";
import type { SystemFeed } from "./system";
import type { ChatSession } from "./types";
import { useBackHandler } from "./useBackHandler";

export interface ChatLayerHandle {
  open: (chatId: string) => void;
  close: () => void;
}

interface ChatLayerProps {
  chats: ChatSession[];
  system?: SystemFeed;
  /** Instead of going back to the list of chats. */
  onLeave?: () => void;
  /** Which chat is open, for a list that stays next to it. */
  onShow?: (chatId: string | null) => void;
}

/**
 * The open conversation over the list of chats (web: `opacity` and `x: 30`). Keeps to itself whether it is open, and is
 * built ahead with the first chat: rendering all of it after the tap left the list standing there for a second.
 */
export const ChatLayer = memo(
  forwardRef<ChatLayerHandle, ChatLayerProps>(function ChatLayer({ chats, system, onLeave, onShow }, ref) {
    const sheet = useItemSheet<{ id: string }>(chats[0], 700);
    const { open, close } = sheet;
    useImperativeHandle(ref, () => ({ open: (id) => open({ id }), close }), [open, close]);

    const leave = useRef(onLeave);
    leave.current = onLeave;
    const goBack = useCallback(() => {
      // The composer stays mounted, and so would the keyboard
      Keyboard.dismiss();
      if (leave.current) leave.current();
      else close();
    }, [close]);

    // The order can be over while its chat is open: that goes away with what it said last
    const found = chats.find((c) => c.id === sheet.item?.id);
    const last = useRef(found);
    if (found) last.current = found;
    const chat = last.current;
    const isOpen = sheet.isOpen && !!found;
    useBackHandler(isOpen, goBack);
    const openId = isOpen && found ? found.id : null;
    useEffect(() => onShow?.(openId), [onShow, openId]);
    const [isSettled, setIsSettled] = useState(false);

    if (!chat || !(sheet.isPrepared || sheet.isInUse)) return null;
    return (
      <View
        collapsable={false}
        style={StyleSheet.absoluteFill}
        pointerEvents={isOpen ? "auto" : "none"}
        accessibilityElementsHidden={!isOpen}
        importantForAccessibility={isOpen ? "auto" : "no-hide-descendants"}
      >
        <Transition
          name={sheet.name}
          isOpen={isOpen}
          kind="fade"
          closedOpacity={0}
          shift={30}
          duration={250}
          isEager
          onRest={setIsSettled}
        >
          <View collapsable={false} style={StyleSheet.absoluteFill}>
            <MessageDetail
              chat={chat}
              system={system}
              session={sheet.session}
              isInUse={sheet.isInUse}
              isSettled={isSettled}
              onBack={goBack}
            />
          </View>
        </Transition>
      </View>
    );
  }),
);
