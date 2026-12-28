import React, { useEffect, useMemo, useState, useTransition, type ReactNode } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useOverlayClosing, useOverlayMoving } from "@repo/ui";
import { EatzyLoader } from "./EatzyLoader";
import { useIsPageVisible } from "./pageVisibility";

/** The loader is drawn and on its way by then. */
const DRAWN_MS = 40;
const FADE_MS = 220;
/** The fading may start late. */
const GONE_MS = 600;

interface FirstOpenProps {
  /** Of something that is neither an `Overlay` nor a page of the bottom bar: those are known. */
  isOpen?: boolean;
  /** How long that takes to slide in. */
  slideMs?: number;
  children: ReactNode;
}

/**
 * What is in a page, a drawer or a sheet that waits out of sight: only a loader until it is first opened. Those used to
 * be built ahead with all they contain, a dozen of them after the splash, and nothing else moved well meanwhile. Now a
 * tap finds the empty surface ready, that slides in at once, and the rest is built when it stands still. Then it stays.
 */
export function FirstOpen({ isOpen = true, slideMs = 0, children }: FirstOpenProps) {
  const isPageVisible = useIsPageVisible();
  const isClosing = useOverlayClosing();
  const isMoving = useOverlayMoving();
  const isSeen = isOpen && isPageVisible && !isClosing && !isMoving;
  const [isBuilt, setIsBuilt] = useState(false);
  const [, startTransition] = useTransition();
  useEffect(() => {
    if (isBuilt || !isSeen) return;
    const timer = setTimeout(() => startTransition(() => setIsBuilt(true)), slideMs + DRAWN_MS);
    return () => clearTimeout(timer);
  }, [isBuilt, isSeen, slideMs, startTransition]);

  // One fades into the other: the first drawing of the content takes a moment, and left nothing on the page
  const [progress] = useState(() => new Animated.Value(0));
  const [isLoaderGone, setIsLoaderGone] = useState(false);
  useEffect(() => {
    if (!isBuilt) return;
    Animated.timing(progress, { toValue: 1, duration: FADE_MS, useNativeDriver: true }).start();
    const timer = setTimeout(() => setIsLoaderGone(true), FADE_MS + GONE_MS);
    return () => clearTimeout(timer);
  }, [isBuilt, progress]);
  const look = useMemo(
    () => ({
      content: [styles.content, { opacity: progress }],
      loader: [styles.loader, { opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }],
    }),
    [progress],
  );

  return (
    <View style={styles.content}>
      {/* Nothing but the opacity on these views: any other change would also send the opacity they had before */}
      {isBuilt ? <Animated.View style={look.content}>{children}</Animated.View> : null}
      {isLoaderGone ? null : (
        <Animated.View style={look.loader} pointerEvents="none">
          <EatzyLoader />
        </Animated.View>
      )}
    </View>
  );
}

/** A page of the bottom bar that is built when it is first opened, see `FirstOpen`. */
export function builtWhenOpened<Props extends object>(Page: React.ComponentType<Props>) {
  return function PageWhenOpened(props: Props) {
    return (
      <FirstOpen>
        <Page {...props} />
      </FirstOpen>
    );
  };
}

const styles = StyleSheet.create({
  loader: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  content: { flex: 1 },
});
