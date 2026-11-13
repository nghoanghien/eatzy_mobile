import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View, type GestureResponderEvent } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import WebView, { type WebViewMessageEvent } from "react-native-webview";
import { pageHtml, type Area, type FromPage, type ToPage } from "@repo/toast-page";
import { toastChannel, type ToastRequest } from "./channel";

/** Room for the highest toast. */
const PAGE_HEIGHT = 340;
/** Making a browser view holds up everything for a moment: it happens behind the splash screen. */
const START_MS = 600;
/** The page needs no address, but without one it may not load pictures. */
const SOURCE = { html: pageHtml, baseUrl: "https://localhost/" };

/**
 * The toasts of the web app themselves (`sileo`), in a see-through browser view over the app. It takes no touches:
 * they go to the app, except for those on the toast, which are passed on to the page. Mount once, above everything.
 */
export function Toaster() {
  const insets = useSafeAreaInsets();
  const web = useRef<WebView>(null);
  const shown = useRef<ToastRequest | null>(null);
  const [isStarted, setIsStarted] = useState(false);
  const [isReady, setIsReady] = useState(false);
  /** Goes up when the system has ended the browser process: a new view is needed then. */
  const [life, setLife] = useState(0);
  const [area, setArea] = useState<Area | null>(null);
  const [isEmpty, setIsEmpty] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setIsStarted(true), START_MS);
    return () => clearTimeout(timer);
  }, []);

  const send = useCallback((message: ToPage) => {
    web.current?.injectJavaScript(`receive(${JSON.stringify(message)});true`);
  }, []);

  useEffect(() => {
    if (!isReady) return;
    return toastChannel.connect((request) => {
      shown.current = request;
      if (!request) return send({ type: "clear" });
      setIsEmpty(false);
      send({ type: "show", id: request.id, kind: request.kind, toast: request.toast });
    });
  }, [isReady, send]);

  const handleMessage = useCallback((e: WebViewMessageEvent) => {
    const message = JSON.parse(e.nativeEvent.data) as FromPage;
    if (message.type === "ready") {
      setIsReady(true);
    } else if (message.type === "area") {
      setArea(message.area);
      setIsEmpty(message.isEmpty);
    } else if (message.id === shown.current?.id) {
      if (message.action === "viewOrder") shown.current.onViewOrder?.();
      else shown.current.onReply?.();
    }
  }, []);

  const restart = useCallback(() => {
    setIsReady(false);
    setArea(null);
    setIsEmpty(true);
    setLife((n) => n + 1);
  }, []);

  const pass = (phase: "down" | "move" | "up" | "cancel") => (e: GestureResponderEvent) =>
    send({ type: "touch", phase, x: e.nativeEvent.pageX, y: e.nativeEvent.pageY - insets.top });

  if (!isStarted) return null;

  return (
    <View pointerEvents="box-none" style={[styles.layer, { top: insets.top }]}>
      {/* Not drawn at all without a toast */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: isEmpty ? 0 : 1 }]}>
        <Page key={life} ref={web} onMessage={handleMessage} onLost={restart} />
      </View>
      {area ? (
        <View
          style={{ position: "absolute", left: area.x, top: area.y, width: area.width, height: area.height }}
          onStartShouldSetResponder={() => true}
          onResponderTerminationRequest={() => false}
          onResponderGrant={pass("down")}
          onResponderMove={pass("move")}
          onResponderRelease={pass("up")}
          onResponderTerminate={pass("cancel")}
        />
      ) : null}
    </View>
  );
}

/** By itself, as the layer above renders at each step of a toast. */
const Page = React.memo(
  React.forwardRef<WebView, { onMessage: (e: WebViewMessageEvent) => void; onLost: () => void }>(function Page(
    { onMessage, onLost },
    ref,
  ) {
    return (
      <WebView
        ref={ref}
        source={SOURCE}
        originWhitelist={ORIGINS}
        onMessage={onMessage}
        onRenderProcessGone={onLost}
        onContentProcessDidTerminate={onLost}
        style={styles.page}
        scrollEnabled={false}
        overScrollMode="never"
        textZoom={100}
        focusable={false}
        setSupportMultipleWindows={false}
      />
    );
  }),
);

const ORIGINS = ["*"];

const styles = StyleSheet.create({
  layer: { position: "absolute", left: 0, right: 0, height: PAGE_HEIGHT, zIndex: 99999, elevation: 99999 },
  page: { flex: 1, backgroundColor: "transparent" },
});
