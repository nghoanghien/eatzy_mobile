import { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing } from "react-native";

/** Tailwind `transition-all`. The web takes twice as long, which reads as a late answer under a finger. */
const FADE = { duration: 220, easing: Easing.bezier(0.4, 0, 0.2, 1), useNativeDriver: true };

/**
 * Which voucher of a section looks chosen. A tap moves it at once, on the native driver; the order behind the sheet
 * works out its new total right after that.
 */
export function useVoucherChoice(selectedId: number | null, onSelect: (id: number | null) => void) {
  const [values] = useState(() => new Map<number, Animated.Value>());
  const shown = useRef(selectedId);

  const chosenOf = (id: number) => {
    let value = values.get(id);
    if (!value) values.set(id, (value = new Animated.Value(shown.current === id ? 1 : 0)));
    return value;
  };

  const show = useCallback(
    (id: number | null) => {
      if (id === shown.current) return;
      const before = shown.current === null ? undefined : values.get(shown.current);
      const next = id === null ? undefined : values.get(id);
      shown.current = id;
      if (before) Animated.timing(before, { ...FADE, toValue: 0 }).start();
      if (next) Animated.timing(next, { ...FADE, toValue: 1 }).start();
    },
    [values],
  );

  // The best match is picked for the customer, and a voucher can stop being valid
  useEffect(() => show(selectedId), [selectedId, show]);

  const select = useRef(onSelect);
  select.current = onSelect;
  const toggle = useCallback(
    (id: number) => {
      const next = shown.current === id ? null : id;
      show(next);
      // The next frame, so that the animation is on its way before the page renders. Of quick taps the last one counts
      requestAnimationFrame(() => {
        if (shown.current === next) select.current(next);
      });
    },
    [show],
  );

  return { chosenOf, toggle };
}
