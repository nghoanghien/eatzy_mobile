import React, { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { useIdleReady } from "../hooks/useIdleReady";
import { PageVisibleContext, useIsPageVisible } from "./pageVisibility";

const MOVE = { duration: 280, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: true };

/** Where a `TabPager` stands. `slideTo` moves it right at the tap; the state that says the same may follow later. */
export function useTabPager<T extends string>(ids: readonly T[], value: T) {
  const goal = useRef(ids.indexOf(value));
  const [place] = useState(() => new Animated.Value(goal.current));
  const all = useRef(ids);
  all.current = ids;
  const slideTo = useCallback(
    (id: T) => {
      const at = all.current.indexOf(id);
      if (goal.current === at) return;
      goal.current = at;
      Animated.timing(place, { ...MOVE, toValue: at }).start();
    },
    [place],
  );
  /** There at once, for a page that is not on screen yet. */
  const jumpTo = useCallback(
    (id: T) => {
      goal.current = all.current.indexOf(id);
      place.stopAnimation();
      place.setValue(goal.current);
    },
    [place],
  );
  useEffect(() => slideTo(value), [slideTo, value]);
  return { place, slideTo, jumpTo };
}

interface TabPagerProps<T extends string> {
  ids: readonly T[];
  value: T;
  /** From `useTabPager`. */
  place: Animated.Value;
  children: (id: T) => ReactNode;
}

/**
 * Pages next to each other that slide sideways, as far as their tabs are apart. They all stay mounted: built at the tap,
 * a list needs a third of a second before it can move.
 */
export function TabPager<T extends string>({ ids, value, place, children }: TabPagerProps<T>) {
  const [width, setWidth] = useState(0);
  const isPrepared = useIdleReady(1200);
  const isVisible = useIsPageVisible();
  // Endless animations wait until the pages stand still, and those of the other pages for as long as nobody sees them
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), MOVE.duration + 40);
    return () => clearTimeout(timer);
  }, [value]);
  const seen = useRef(new Set<T>()).current;
  seen.add(value);
  return (
    <View className="flex-1 overflow-hidden" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {ids.map((id, at) =>
        isPrepared || seen.has(id) ? (
          // Nothing but the slide on the view that moves: any other change would also send the place it had before
          <Animated.View
            key={id}
            pointerEvents="box-none"
            style={[
              StyleSheet.absoluteFill,
              {
                transform: [
                  { translateX: place.interpolate({ inputRange: [at - 1, at + 1], outputRange: [width, -width] }) },
                ],
              },
            ]}
          >
            <View
              pointerEvents={id === value ? "auto" : "none"}
              accessibilityElementsHidden={id !== value}
              importantForAccessibility={id === value ? "auto" : "no-hide-descendants"}
              style={StyleSheet.absoluteFill}
            >
              <PageVisibleContext.Provider value={isVisible && id === value && id === settled}>
                {children(id)}
              </PageVisibleContext.Provider>
            </View>
          </Animated.View>
        ) : null,
      )}
    </View>
  );
}
