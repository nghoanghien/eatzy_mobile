import { useEffect, useState } from "react";

/** Long enough for the shapes to be seen as such, and not as a flicker. */
const SHAPES_MS = 220;

/**
 * What a list was asked for, a moment later. Until then the page shows its shapes: they answer a tap at once, which the
 * rows cannot. `value` has to stay the same object while nothing changes.
 */
export function useSettled<T>(value: T) {
  // Not even at first: a page that is opened before it was built has its shapes to show
  const [settled, setSettled] = useState<T | null>(null);
  useEffect(() => {
    // Not as a transition: that gives way to every frame of the shapes, and takes three times as long
    const timer = setTimeout(() => setSettled(value), SHAPES_MS);
    return () => clearTimeout(timer);
  }, [value]);
  return { settled: settled ?? value, isWaiting: settled !== value };
}
