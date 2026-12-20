import React, { createContext, forwardRef, useContext, useEffect, useId, useImperativeHandle, useRef } from "react";
import { ScrollView, type ScrollViewProps } from "react-native";

/** Where on the screen a list lies that has been scrolled down, from left to right. */
export interface InnerPlace {
  left: number;
  right: number;
}

/** Tells the page around it, which can be pulled down to load it again, `null` for a list that is at its top. */
export const InnerScrollContext = createContext<(id: string, place: InnerPlace | null) => void>(() => {});

/**
 * A list that scrolls inside a page with `PullToRefresh`. Without it the page, which is at its own top, would take every
 * pull down for itself, and the list could not be scrolled back up.
 */
export const InnerScroll = forwardRef<ScrollView, ScrollViewProps>(function InnerScroll(props, ref) {
  const tell = useContext(InnerScrollContext);
  const id = useId();
  const list = useRef<ScrollView>(null);
  useImperativeHandle(ref, () => list.current!);
  const isAway = useRef(false);
  useEffect(() => () => tell(id, null), [id, tell]);

  return (
    <ScrollView
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={16}
      {...props}
      ref={list}
      onScroll={(e) => {
        const next = e.nativeEvent.contentOffset.y > 0.5;
        if (next !== isAway.current) {
          isAway.current = next;
          if (next) {
            // The page may have been turned or narrowed since the last time
            const box = list.current as unknown as {
              measureInWindow: (done: (x: number, y: number, width: number) => void) => void;
            } | null;
            box?.measureInWindow((x, _y, width) => {
              if (isAway.current) tell(id, { left: x, right: x + width });
            });
          } else tell(id, null);
        }
        props.onScroll?.(e);
      }}
    />
  );
});
