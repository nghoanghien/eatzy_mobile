import React, { useCallback, useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { Animated, StyleSheet, View, useWindowDimensions } from "react-native";
import { FirstOpen } from "../ui/FirstOpen";
import { PageVisibleContext, useIsPageVisible } from "../ui/pageVisibility";

const PAGE_SPRING = {
  damping: 25,
  stiffness: 180,
  mass: 0.8,
  overshootClamping: true,
  restDisplacementThreshold: 0.001,
  restSpeedThreshold: 0.01,
  useNativeDriver: true,
};
const EXIT_MS = 600;
/** By then a page that comes in stands still. */
const ENTER_MS = 420;

/**
 * Where the pages are, 1 being off the screen. `open` lists the pages that should be on it. It moves them on the tap
 * itself, on the native driver, before React has rendered anything.
 */
export function useSlidePages<Id extends string>(ids: readonly Id[]) {
  const [pages] = useState(() => new Map(ids.map((id) => [id, { away: new Animated.Value(1), isOpen: false }])));
  const open = useCallback(
    (openIds: readonly Id[]) =>
      pages.forEach((page, id) => {
        const isOpen = openIds.includes(id);
        if (page.isOpen === isOpen) return;
        page.isOpen = isOpen;
        Animated.spring(page.away, { ...PAGE_SPRING, toValue: isOpen ? 0 : 1 }).start();
      }),
    [pages],
  );
  const awayOf = (id: Id) => pages.get(id)!.away;
  return { open, awayOf };
}

interface SlidePageProps {
  /** From `useSlidePages`. */
  away: Animated.Value;
  isOpen: boolean;
  /** Have it ready, off the screen and empty, for a later tap. See `FirstOpen`. */
  isPrepared: boolean;
  children: ReactNode;
}

/** Full screen page of the Profile tab that slides in from the right and stays mounted next to it. */
export function SlidePage({ away, isOpen, isPrepared, children }: SlidePageProps) {
  const { width } = useWindowDimensions();
  const isPageVisible = useIsPageVisible();
  const slide = { transform: [{ translateX: away.interpolate({ inputRange: [0, 1], outputRange: [0, width] }) }] };

  // Every visit starts afresh, as on the web where the page is built on opening
  const [visit, setVisit] = useState(0);
  const [, startTransition] = useTransition();
  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen) {
      wasOpen.current = true;
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    const timer = setTimeout(() => startTransition(() => setVisit((n) => n + 1)), EXIT_MS);
    return () => clearTimeout(timer);
  }, [isOpen, startTransition]);

  // Once opened it stays. Closed before the pages were prepared it used to be taken away on its way out: that stops the
  // movement, and when it came back it stood where it had been then, blank, over a part of all other pages
  const isKept = useRef(false);
  if (isOpen) isKept.current = true;
  if (!isPrepared && !isKept.current) return null;
  return (
    // Nothing but the slide on the view that moves: any other change would also send the place it had before
    <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, slide]}>
      <View collapsable={false} pointerEvents={isOpen ? "auto" : "none"} style={styles.page}>
        <PageVisibleContext.Provider value={isPageVisible && isOpen}>
          <FirstOpen slideMs={ENTER_MS}>
            <React.Fragment key={visit}>{children}</React.Fragment>
          </FirstOpen>
        </PageVisibleContext.Provider>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({ page: { ...StyleSheet.absoluteFillObject, backgroundColor: "#F7F7F7" } });
