import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { tellOverlay } from "@repo/ui";
import { useIdleReady } from "./useIdleReady";

/** By then the sheet is out of sight. */
const CLEAN_UP_MS = 600;

/**
 * State of a sheet that shows one item of a list. It is built ahead with `first`, so that a tap finds it there: the
 * backdrop answers at once, and so does the sheet if it already shows the right item. Otherwise it waits for React to
 * fill in the other one, rather than come up with the wrong name on it.
 *
 * `session` changes with every visit: that is when the content has to forget what was chosen in it. `isInUse` lasts
 * from the tap until the sheet is out of sight, for what must not run ahead of time.
 */
export function useItemSheet<T extends { id: string | number }>(first: T | null | undefined, delay: number) {
  const name = useId();
  const backdropName = `${name}-backdrop`;
  const [state, setState] = useState<{
    item: T | null;
    isOpen: boolean;
    isInUse: boolean;
    session: number;
  }>({
    item: null,
    isOpen: false,
    isInUse: false,
    session: 0,
  });
  const { isOpen, isInUse, session } = state;
  const item = state.item ?? first ?? null;
  const isPrepared = useIdleReady(delay, !!item);

  const shownId = useRef<T["id"] | null>(null);
  useLayoutEffect(() => {
    shownId.current = item?.id ?? null;
  }, [item]);
  const isUsed = useRef(false);

  const open = useCallback(
    (next: T) => {
      const wasUsed = isUsed.current;
      isUsed.current = true;
      tellOverlay(backdropName, true);
      if (shownId.current === next.id && !wasUsed) tellOverlay(name, true);
      setState((s) => ({
        item: next,
        isOpen: true,
        isInUse: true,
        session: wasUsed ? s.session + 1 : s.session,
      }));
    },
    [backdropName, name],
  );

  const close = useCallback(() => {
    tellOverlay(backdropName, false);
    tellOverlay(name, false);
    setState((s) => ({ ...s, isOpen: false }));
  }, [backdropName, name]);

  useEffect(() => {
    if (isOpen || !isUsed.current) return;
    const timer = setTimeout(() => {
      isUsed.current = false;
      setState((s) => ({ ...s, isInUse: false, session: s.session + 1 }));
    }, CLEAN_UP_MS);
    return () => clearTimeout(timer);
  }, [isOpen]);

  return {
    name,
    backdropName,
    item,
    isOpen,
    isInUse,
    session,
    isPrepared,
    open,
    close,
  };
}
