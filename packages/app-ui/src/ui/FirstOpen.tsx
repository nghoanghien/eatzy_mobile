import React, { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { useOverlayClosing, useOverlayMoving } from "@repo/ui";
import { EatzyLoader } from "./EatzyLoader";
import { useIsPageVisible } from "./pageVisibility";

/** The loader is drawn and on its way by then. */
const DRAWN_MS = 40;
const FADE_MS = 220;
/** The fading may start late. */
const GONE_MS = 600;

/** The `id`s that have been opened since the app was started. */
const known = new Set<string>();

interface FirstOpenProps {
  /** Of the page, the drawer or the sheet it is in: the loader lies on it, and hides what is being built below. */
  surface?: string;
  /** For something that is taken away and comes back, as with a page of the navigator. From then on it is built ahead. */
  id?: string;
  /** It may be built before it is opened: there is time for it, see `useIdleReady`. */
  isAhead?: boolean;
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
export function FirstOpen({
  surface = "#F7F7F7",
  id,
  isAhead = false,
  isOpen = true,
  slideMs = 0,
  children,
}: FirstOpenProps) {
  const isPageVisible = useIsPageVisible();
  const isClosing = useOverlayClosing();
  const isMoving = useOverlayMoving();
  const isSeen = isOpen && isPageVisible && !isClosing && !isMoving;
  const [isBuilt, setIsBuilt] = useState(false);
  const [, startTransition] = useTransition();
  useEffect(() => {
    if (isSeen && id) known.add(id);
    const mayBeEarly = isAhead || (!!id && known.has(id));
    if (isBuilt || !(isSeen || (mayBeEarly && !isMoving))) return;
    const timer = setTimeout(() => startTransition(() => setIsBuilt(true)), slideMs + DRAWN_MS);
    return () => clearTimeout(timer);
  }, [id, isAhead, isBuilt, isMoving, isSeen, slideMs, startTransition]);

  // Only the loader fades, over the finished content: half transparent, a whole page is drawn twice in every frame
  const [opacity] = useState(() => new Animated.Value(1));
  const [isLoaderGone, setIsLoaderGone] = useState(false);
  const wasSeen = useRef(isSeen);
  wasSeen.current = isSeen;
  useEffect(() => {
    if (!isBuilt) return;
    if (!wasSeen.current) return setIsLoaderGone(true);
    Animated.timing(opacity, { toValue: 0, duration: FADE_MS, useNativeDriver: true }).start();
    const timer = setTimeout(() => setIsLoaderGone(true), FADE_MS + GONE_MS);
    return () => clearTimeout(timer);
  }, [isBuilt, opacity]);
  const loader = useMemo(() => [styles.loader, { backgroundColor: surface, opacity }], [opacity, surface]);

  return (
    <View style={styles.content}>
      {isBuilt ? children : null}
      {isLoaderGone ? null : (
        // Nothing but the opacity on this view: any other change would also send the opacity it had before
        <Animated.View style={loader} pointerEvents="none">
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
