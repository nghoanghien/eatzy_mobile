import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Image,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ViewToken,
} from "react-native";
import { personPhoto } from "@repo/lib";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  AlertCircle,
  AnimatePresence,
  ChevronDown,
  ChevronLeft,
  ImageWithFallback,
  Info,
  MessageSquare,
  MotiView,
  Send,
  placeholderImages,
  useKeyboardInset,
  Pressable,
} from "@repo/ui";
import type { OrderResponse } from "@repo/types";
import { EmptyState } from "../ui/EmptyState";
import { LoopView } from "../ui/LoopView";
import { useIsTablet, usePageWidth } from "../ui/wide";
import { ChatBubble, type LocalMessage } from "./ChatBubble";
import { MessageDetailShimmer } from "./MessageShimmers";
import { setActiveChat } from "./feed";
import { chatHost, chatWords } from "./host";
import { CompactOrderCard, ORDER_CARD_SPACE, StickyOrderHeaderCard } from "./StickyOrderHeaderCard";
import { orderIdOf, type ChatSession } from "./types";
import { useChatSession } from "./useChatSession";
import { PANE_BOTTOM } from "./pane";

/** Of its header without the status bar. On a tablet the order is in it too. */
const useHeader = () => (useIsTablet() ? 88 : 68);
/** On a tablet it is a card with room around it. */
function usePane() {
  const insets = useSafeAreaInsets();
  return useIsTablet()
    ? { top: 0, bottom: 0, below: insets.bottom + PANE_BOTTOM }
    : { top: insets.top, bottom: insets.bottom, below: insets.bottom };
}
const COMPOSER = 72;
const PATTERN_WIDTH = 360;
const PATTERN_HEIGHT = Math.round((PATTERN_WIDTH * 1024) / 572);
const MINUTE = 60000;
const VIEWABILITY = { itemVisiblePercentThreshold: 60 };

function dayLabel(date: Date) {
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

interface Row {
  message: LocalMessage;
  day: string | null;
  joinsPrev: boolean;
  joinsNext: boolean;
}

/** Groups messages of one sender within a minute and marks where a new day starts. */
function toRows(messages: LocalMessage[]): Row[] {
  const joins = (a?: LocalMessage, b?: LocalMessage) => {
    if (!a || !b || a.senderId !== b.senderId) return false;
    const [from, to] = [new Date(a.timestamp), new Date(b.timestamp)];
    return to.getTime() - from.getTime() < MINUTE && from.toDateString() === to.toDateString();
  };
  return messages.map((message, i) => {
    const date = new Date(message.timestamp);
    const prev = messages[i - 1];
    const isNewDay = !prev || new Date(prev.timestamp).toDateString() !== date.toDateString();
    return {
      message,
      day: isNewDay ? dayLabel(date) : null,
      joinsPrev: joins(prev, message),
      joinsNext: joins(message, messages[i + 1]),
    };
  });
}

interface ConversationHandle {
  send: (text: string) => void;
  noteTyping: () => void;
  scrollToEnd: () => void;
}

interface ConversationProps {
  chat: ChatSession;
  /** The page has come in: drawing the bubbles before that would hold it up. */
  isSettled: boolean;
  keyboard: ReturnType<typeof useKeyboardInset>["height"];
  hasOrderCard: boolean;
  onOrder: (order: OrderResponse | null) => void;
  /** Whether the way back to the newest message is needed, and how many unread ones are down there. */
  onAwayFromEnd: (isFar: boolean, unreadBelow: number) => void;
}

/** The messages of one chat. From here on the chat is open: they are marked as read. */
const Conversation = memo(
  forwardRef<ConversationHandle, ConversationProps>(function Conversation(
    { chat, isSettled, keyboard, hasOrderCard, onOrder, onAwayFromEnd },
    ref,
  ) {
    const pane = usePane();
    const header = useHeader();
    const listRef = useRef<FlatList<Row>>(null);
    const [isFar, setIsFar] = useState(false);
    const [lastVisible, setLastVisible] = useState(Infinity);

    // How many were unread on opening; the hook marks them as read right away
    const unread = useRef(chat.unreadCount || 0).current;

    const orderId = orderIdOf(chat.id);
    const { messages, order, isLoading, isError, sendMessage, refetch, handleUserTyping, partnerIsTyping } =
      useChatSession(orderId);

    const rows = useMemo(() => toRows(messages), [messages]);
    const [historySize, setHistorySize] = useState<number | null>(null);
    if (historySize === null && !isLoading && rows.length > 0) setHistorySize(rows.length);
    const firstUnread = unread > 0 && historySize !== null ? historySize - unread : -1;
    const unreadBelow = firstUnread < 0 ? 0 : Math.max(0, (historySize ?? 0) - Math.max(firstUnread, lastVisible + 1));

    // Bubbles pop in once; the ones that scroll back into view must not do it again
    const shown = useRef(new Set<string>()).current;

    // Tell the unread-count hooks which conversation is on screen
    useEffect(() => {
      setActiveChat(orderId);
      return () => setActiveChat(null);
    }, [orderId]);

    const scrollToEnd = useCallback((animated = true) => listRef.current?.scrollToEnd({ animated }), []);

    // Open on the first unread message, otherwise on the newest one
    const isListed = isSettled && historySize !== null;
    useEffect(() => {
      if (!isListed) return;
      const timer = setTimeout(() => {
        if (firstUnread > 0)
          listRef.current?.scrollToIndex({ index: firstUnread, viewPosition: 0.66, animated: false });
        else scrollToEnd(false);
      }, 60);
      return () => clearTimeout(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the history is there
    }, [isListed]);

    // Follow new messages, and keep the newest one above the keyboard
    const lengthRef = useRef(0);
    const onContentSizeChange = () => {
      const grew = historySize !== null && rows.length > Math.max(historySize, lengthRef.current);
      lengthRef.current = rows.length;
      if (grew || (partnerIsTyping && !isFar)) scrollToEnd();
    };
    useEffect(() => {
      const sub = Keyboard.addListener("keyboardDidShow", () => {
        if (!isFar) scrollToEnd();
      });
      return () => sub.remove();
    }, [isFar, scrollToEnd]);

    const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const last = viewableItems[viewableItems.length - 1]?.index;
      if (last != null) setLastVisible(last);
    }).current;

    const onScroll = ({ nativeEvent: e }: NativeSyntheticEvent<NativeScrollEvent>) =>
      setIsFar(e.contentSize.height - e.contentOffset.y - e.layoutMeasurement.height > 300);

    useEffect(() => onOrder(order), [onOrder, order]);
    useEffect(() => onAwayFromEnd(isFar, unreadBelow), [onAwayFromEnd, isFar, unreadBelow]);
    useImperativeHandle(
      ref,
      () => ({
        send: sendMessage,
        noteTyping: handleUserTyping,
        scrollToEnd: () => scrollToEnd(),
      }),
      [sendMessage, handleUserTyping, scrollToEnd],
    );

    const renderRow = useCallback(
      ({ item, index }: { item: Row; index: number }) => {
        const { id } = item.message;
        const isNew = !shown.has(id);
        shown.add(id);
        return (
          <View style={{ marginBottom: item.joinsNext ? 8 : 24 }}>
            {item.day && (
              <View className="items-center my-6">
                <View
                  className="bg-gray-100 px-4 py-1.5 rounded-full border-2 border-white/40"
                  style={{ boxShadow: "0 0 12px rgba(0,0,0,0.1)" }}
                >
                  <Text className="text-[13px] leading-[19px] font-bold text-gray-500 tracking-tight">{item.day}</Text>
                </View>
              </View>
            )}
            {index === firstUnread && <UnreadDivider />}
            <ChatBubble
              message={item.message}
              joinsPrev={item.joinsPrev}
              joinsNext={item.joinsNext}
              delay={isNew ? Math.min(Math.max((historySize ?? 0) - 1 - index, 0), 10) * 0.08 : null}
            />
          </View>
        );
      },
      [firstUnread, historySize, shown],
    );

    // The keyboard height is negative while it is open
    const listStyle = useAnimatedStyle(() => ({ marginBottom: Math.max(0, -keyboard.value - pane.below) }));

    const top = pane.top + header + (hasOrderCard ? ORDER_CARD_SPACE : 0);
    const state = isError ? "error" : isLoading ? "loading" : rows.length === 0 ? "empty" : "list";
    if (!isSettled) return null;

    return (
      <Animated.View style={[styles.fill, listStyle]}>
        {state === "list" ? (
          <FlatList
            ref={listRef}
            data={rows}
            keyExtractor={(r) => r.message.id}
            renderItem={renderRow}
            contentContainerStyle={{
              paddingTop: top,
              paddingHorizontal: 12,
              paddingBottom: COMPOSER + pane.bottom + 8,
            }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={onScroll}
            scrollEventThrottle={32}
            onContentSizeChange={onContentSizeChange}
            onViewableItemsChanged={onViewable}
            viewabilityConfig={VIEWABILITY}
            onScrollToIndexFailed={() => scrollToEnd(false)}
            ListFooterComponent={partnerIsTyping ? <TypingBubble name={chat.partnerName} /> : null}
          />
        ) : state === "loading" ? (
          <View style={{ paddingTop: top + 24, paddingHorizontal: 12 }}>
            <MessageDetailShimmer />
          </View>
        ) : (
          <View className="flex-1 items-center justify-center px-6" style={{ paddingTop: top }}>
            {state === "error" ? (
              <EmptyState
                icon={AlertCircle}
                title="Failed to Load Chat"
                description="We couldn't retrieve the message history for this order. Please check your connection and try again."
                buttonText="Retry"
                onButtonPress={refetch}
              />
            ) : (
              <EmptyState icon={MessageSquare} title="No messages yet" description={chatWords().empty} />
            )}
          </View>
        )}
      </Animated.View>
    );
  }),
);

interface MessageDetailProps {
  chat: ChatSession;
  /** Another number: a new visit, which loads the messages again. */
  session: number;
  /** `false` while it only waits to be opened, and must not mark anything as read. */
  isInUse: boolean;
  isSettled: boolean;
  onBack: () => void;
}

/**
 * One conversation: order card in the header, bubbles over the food pattern, and the composer. All but the messages can
 * be built before it is opened.
 */
export const MessageDetail = memo(function MessageDetail({
  chat,
  session,
  isInUse,
  isSettled,
  onBack,
}: MessageDetailProps) {
  const pane = usePane();
  const header = useHeader();
  const isTablet = useIsTablet();
  /** Held upright, a tablet has the order below the name as a phone does. */
  const isInHeader = usePageWidth() >= 900 && isTablet;
  const { height: keyboard } = useKeyboardInset();
  const conversation = useRef<ConversationHandle>(null);
  const [stickyOrder, setStickyOrder] = useState<OrderResponse | null>(null);
  const [{ isFar, unreadBelow }, setAway] = useState({
    isFar: false,
    unreadBelow: 0,
  });
  const onAwayFromEnd = useCallback(
    (nextIsFar: boolean, nextUnread: number) => setAway({ isFar: nextIsFar, unreadBelow: nextUnread }),
    [],
  );
  useEffect(() => {
    if (isInUse) return;
    setStickyOrder(null);
    setAway({ isFar: false, unreadBelow: 0 });
  }, [isInUse]);

  const openOrder = () => {
    const orderId = orderIdOf(chat.id);
    if (orderId) chatHost().openOrder(orderId);
  };

  // The keyboard height is negative while it is open
  const liftStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.min(0, keyboard.value + pane.below) }],
  }));

  return (
    <View className="flex-1 bg-[#F9FAFB] overflow-hidden">
      <Pattern />

      <View style={styles.fill}>
        {isInUse && (
          <Conversation
            key={`${chat.id}-${session}`}
            ref={conversation}
            chat={chat}
            isSettled={isSettled}
            keyboard={keyboard}
            hasOrderCard={!!stickyOrder && !isInHeader}
            onOrder={setStickyOrder}
            onAwayFromEnd={onAwayFromEnd}
          />
        )}
      </View>

      {/* Header */}
      <View style={[styles.header, { paddingTop: pane.top }]}>
        <View className={`flex-row items-center gap-4 ${isTablet ? "px-4" : "px-3"}`} style={{ height: header }}>
          <View className="flex-1 min-w-0 flex-row items-center gap-3">
            {/* On a tablet the list stays beside it */}
            {isTablet ? null : (
              <RoundButton label="Back" onPress={onBack}>
                <ChevronLeft size={20} color="#374151" strokeWidth={2.5} />
              </RoundButton>
            )}
            <View
              className={isTablet ? "h-12 w-12 rounded-full bg-white" : "w-11 h-11 rounded-[18px] bg-white"}
              style={{ boxShadow: "0 0 0 2px #fff, 0 1px 4px rgba(0,0,0,0.12)" }}
            >
              <ImageWithFallback
                src={personPhoto(chat.partnerAvatar, chat.partnerName)}
                placeholderMode="avatar"
                containerClassName={`w-full h-full overflow-hidden ${isTablet ? "rounded-full" : "rounded-[18px]"}`}
                className="w-full h-full"
                contentFit="cover"
              />
            </View>
            <View className="flex-1 min-w-0">
              <Text numberOfLines={1} className="font-bold text-gray-700 text-lg leading-[23px] tracking-tight">
                {chat.partnerName}
              </Text>
              <View className="flex-row items-center gap-2 mt-0.5">
                <View
                  className={`w-1.5 h-1.5 rounded-full ${chat.type === "system" ? "bg-blue-400" : "bg-lime-500"}`}
                />
                <Text className="text-xs font-medium text-gray-500">
                  {chat.type === "system" ? "Eatzy Official" : chatWords().partner}
                </Text>
              </View>
            </View>
          </View>
          {isInHeader && stickyOrder ? <CompactOrderCard order={stickyOrder} onPress={openOrder} /> : null}
          <RoundButton label="Order info" onPress={openOrder}>
            <Info size={20} color="#4B5563" />
          </RoundButton>
        </View>
        {stickyOrder && !isInHeader ? (
          <MotiView
            from={{ height: 0, opacity: 0 }}
            animate={{ height: ORDER_CARD_SPACE, opacity: 1 }}
            transition={{ type: "timing", duration: 300 }}
          >
            <StickyOrderHeaderCard order={stickyOrder} onPress={openOrder} />
          </MotiView>
        ) : null}
      </View>

      {/* Composer, with the way back to the newest message above it */}
      <Animated.View style={[styles.composerSlot, liftStyle]} pointerEvents="box-none">
        <AnimatePresence>
          {isFar && (
            <MotiView
              key={unreadBelow > 0 ? "unread" : "down"}
              from={{ opacity: 0, scale: 0.6, translateY: 20 }}
              animate={{ opacity: 1, scale: 1, translateY: 0 }}
              exit={{ opacity: 0, scale: 0.6, translateY: 20 }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              style={{ alignSelf: unreadBelow > 0 ? "center" : "flex-end", marginRight: unreadBelow > 0 ? 0 : 24 }}
              className="mb-4"
            >
              <Pressable
                onPress={() => conversation.current?.scrollToEnd()}
                accessibilityLabel="Scroll to newest message"
                className={`bg-white rounded-full flex-row items-center justify-center gap-1.5 border border-gray-100 active:scale-95 ${
                  unreadBelow > 0 ? "px-4 py-2" : "w-12 h-12"
                }`}
                style={{ boxShadow: "0 4px 16px rgba(0,0,0,0.15)" }}
              >
                {unreadBelow > 0 && (
                  <Text className="text-[12px] font-bold tracking-tight text-gray-600">
                    {unreadBelow} tin nhắn chưa đọc
                  </Text>
                )}
                <ChevronDown
                  size={unreadBelow > 0 ? 14 : 22}
                  color={unreadBelow > 0 ? "#78C841" : "#4B5563"}
                  strokeWidth={2.5}
                />
              </Pressable>
            </MotiView>
          )}
        </AnimatePresence>
        <Composer
          key={session}
          isSystem={chat.type === "system"}
          bottom={pane.bottom}
          onTyping={() => conversation.current?.noteTyping()}
          onSend={(text) => conversation.current?.send(text)}
        />
      </Animated.View>
    </View>
  );
});

interface ComposerProps {
  isSystem: boolean;
  bottom: number;
  onTyping: () => void;
  onSend: (text: string) => void;
}

/** Keeps the draft to itself, so typing does not redraw the messages. */
function Composer({ isSystem, bottom, onTyping, onSend }: ComposerProps) {
  const [text, setText] = useState("");
  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text);
    setText("");
  };
  return (
    <View style={[styles.composer, { paddingBottom: 12 + bottom }]}>
      {isSystem ? (
        <View className="flex-row items-center justify-center gap-3 p-4 bg-white/50 border-2 border-white rounded-[24px]">
          <Info size={20} color="#9CA3AF" />
          <Text className="text-[13px] font-bold uppercase tracking-tight text-gray-400">
            Official Eatzy Communication Channel
          </Text>
        </View>
      ) : (
        <View style={styles.input}>
          <TextInput
            value={text}
            onChangeText={(t) => {
              setText(t);
              onTyping();
            }}
            multiline
            placeholder="Type a message here"
            placeholderTextColor="#9CA3AF"
            className="min-h-[46px] max-h-[120px] py-3 pl-4 pr-12 text-[15px] leading-[21px] tracking-tight text-gray-800"
          />
          <Pressable
            onPress={handleSend}
            accessibilityLabel="Send"
            hitSlop={12}
            className="absolute right-5 bottom-3.5 active:scale-90"
          >
            <Send size={20} color="#111827" />
          </Pressable>
        </View>
      )}
    </View>
  );
}

function RoundButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={label}
      className="w-10 h-10 rounded-full bg-white/60 border border-gray-100 items-center justify-center active:scale-90"
      style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
    >
      {children}
    </Pressable>
  );
}

/** Food drawings behind the messages, tiled at the web's 360px. */
const Pattern = memo(function Pattern() {
  const { width, height } = useWindowDimensions();
  const columns = Math.ceil(width / PATTERN_WIDTH);
  const lines = Math.ceil(height / PATTERN_HEIGHT);
  return (
    <View pointerEvents="none" style={styles.pattern}>
      {Array.from({ length: columns * lines }, (_, i) => (
        <Image
          key={i}
          source={placeholderImages.backgroundPatternLight}
          fadeDuration={0}
          style={{
            position: "absolute",
            left: (i % columns) * PATTERN_WIDTH,
            top: Math.floor(i / columns) * PATTERN_HEIGHT,
            width: PATTERN_WIDTH,
            height: PATTERN_HEIGHT,
          }}
        />
      ))}
    </View>
  );
});

/** Plain grey line of text between two dashed lines. */
function UnreadDivider() {
  return (
    <View className="flex-row items-center gap-3 my-6">
      <View className="flex-1 h-px border-t border-dashed border-gray-400/70" />
      <Text className="text-[12px] leading-[18px] font-medium text-gray-400">Tin nhắn chưa đọc</Text>
      <View className="flex-1 h-px border-t border-dashed border-gray-400/70" />
    </View>
  );
}

function TypingBubble({ name }: { name: string }) {
  return (
    <MotiView
      from={{ opacity: 0, translateY: 10, scale: 0.8 }}
      animate={{ opacity: 1, translateY: 0, scale: 1 }}
      className="flex-row items-center gap-2 mb-4 self-start px-4 py-3 rounded-[24px] rounded-bl-[8px] border-2 border-white bg-[#FBFCFC]"
      style={{ boxShadow: "0 0 20px rgba(0,0,0,0.12)" }}
    >
      <View className="flex-row gap-1">
        {[0, 1, 2].map((i) => (
          <LoopView key={i} from={{ translateY: 0 }} to={{ translateY: -4 }} duration={500} delay={i * 150} reverse>
            <View className="w-1.5 h-1.5 bg-gray-500 rounded-full" />
          </LoopView>
        ))}
      </View>
      <Text className="text-[11px] font-bold text-gray-500 tracking-tight uppercase">{name} đang soạn tin...</Text>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  pattern: { ...StyleSheet.absoluteFillObject, opacity: 0.32, overflow: "hidden" },
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(247,247,247,0.94)",
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    boxShadow: "0 10px 40px rgba(0,0,0,0.1)",
  },
  composerSlot: { position: "absolute", left: 0, right: 0, bottom: 0 },
  composer: {
    padding: 12,
    backgroundColor: "rgba(247,247,247,0.94)",
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    boxShadow: "0 -10px 40px rgba(0,0,0,0.1)",
  },
  input: {
    backgroundColor: "#FBFBFB",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#fff",
    overflow: "hidden",
    boxShadow: "inset 0 0 18px rgba(0,0,0,0.08)",
  },
});
