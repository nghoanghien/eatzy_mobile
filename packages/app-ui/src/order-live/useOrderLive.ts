import { useEffect, useRef } from "react";
import { AppState, Linking, PermissionsAndroid, Platform } from "react-native";
import { getLinkingURL } from "expo-linking";
import { useSocket } from "@repo/socket";
import { nativeLiveOrder, type News } from "../../modules/live-order";
import { makeFollower, type LiveRole } from "./follower";

const isInFront = () => AppState.currentState === "active";

async function askPermission() {
  if (Platform.OS === "android" && Number(Platform.Version) >= 33)
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS!);
  await nativeLiveOrder?.askPermission?.();
}

/** Something to tell while the app is not on screen, where a toast would not be seen. */
export function notifyAway(news: News): boolean {
  if (!nativeLiveOrder || isInFront()) return false;
  void nativeLiveOrder.notify(news).catch(() => {});
  return true;
}

interface Options {
  /** Looks again whenever this is another one. */
  trigger: unknown;
  /** Notifications also while the app is on screen: for an app that does not tell the news itself. */
  isToldInFront?: boolean;
}

/** Keeps the live card and the notifications of the phone up to date, as long as it is mounted. `role` must not change. */
export function useOrderLive<State>(role: LiveRole<State>, { trigger, isToldInFront = false }: Options) {
  const check = useRef<() => void>(() => {});
  useEffect(() => {
    if (!nativeLiveOrder) return;
    const follower = makeFollower(role, nativeLiveOrder, {
      isNewsWanted: () => isToldInFront || !isInFront(),
      onFirstCard: askPermission,
    });
    check.current = () => void follower.check();
    const listeners = [
      nativeLiveOrder.addListener("onTick", check.current),
      AppState.addEventListener("change", check.current),
    ];
    return () => {
      check.current = () => {};
      listeners.forEach((listener) => listener.remove());
      follower.stop();
    };
  }, [role, isToldInFront]);
  useEffect(() => check.current(), [role, trigger]);
  return check;
}

/** The same with the live connection of the customer and the driver: news over it is told at once. */
export function useSocketOrderLive<State>(role: LiveRole<State>, options: Options) {
  const check = useOrderLive(role, options);
  const { connected, subscribe, wake } = useSocket();
  useEffect(
    () => (connected ? subscribe("/user/queue/orders", () => check.current()) : undefined),
    [check, connected, subscribe],
  );
  // The timer that would connect again does not run in the background
  useEffect(() => {
    if (connected) return;
    const listener = nativeLiveOrder?.addListener("onTick", wake);
    return () => listener?.remove();
  }, [connected, wake]);
}

const ORDER_LINK = /[?&](order|chat)=(\d+)/;
/** The link that started the app is there to be read for as long as the app runs. */
let handledStart = false;

/** Tells which order, or whose chat, somebody tapped on in a notification or on the live card. */
export function useOpenedOrder(onOpen: (what: "order" | "chat", orderId: number) => void) {
  const latest = useRef(onOpen);
  latest.current = onOpen;
  useEffect(() => {
    const open = (url: string | null | undefined) => {
      const [, what, id] = url?.match(ORDER_LINK) ?? [];
      if (what) latest.current(what as "order" | "chat", Number(id));
    };
    const takeTapped = () => open(nativeLiveOrder?.takeOpenedUrl?.());
    if (!handledStart) open(getLinkingURL());
    handledStart = true;
    takeTapped();
    const listeners = [
      Linking.addEventListener("url", ({ url }) => open(url)),
      ...(Platform.OS === "ios" && nativeLiveOrder ? [nativeLiveOrder.addListener("onOpen", takeTapped)] : []),
    ];
    return () => listeners.forEach((listener) => listener.remove());
  }, []);
}
