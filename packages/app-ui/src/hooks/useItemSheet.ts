import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useTransition } from "react";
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
 *
 * `isKeyed`: for a form, which is built anew for another item or visit (see `useFormKey`). `first` is then what it is
 * mostly opened with, and what it goes back to.
 *
 * `isInstant`: for a kit `Sheet` with a title that suits every item. It moves at the tap whichever item it is, with grey
 * shapes in it until it has stopped. Together with `isKeyed`: for a `SheetFrame`, with the form in it built anew.
 */
export function useItemSheet<T extends { id: string | number }>(
  first: T | null | undefined,
  delay: number,
  { isKeyed = false, isInstant = false } = {},
) {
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
  const [, startTransition] = useTransition();

  const open = useCallback(
    (next: T) => {
      const wasUsed = isUsed.current;
      isUsed.current = true;
      const isReady = shownId.current === next.id && !wasUsed;
      if (isReady || !isKeyed || isInstant) tellOverlay(backdropName, true);
      if (isReady || isInstant) tellOverlay(name, true);
      setState((s) => ({
        item: next,
        isOpen: true,
        isInUse: true,
        session: wasUsed ? s.session + 1 : s.session,
      }));
    },
    [backdropName, isInstant, isKeyed, name],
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
      startTransition(() =>
        setState((s) => ({ ...s, item: isKeyed ? null : s.item, isInUse: false, session: s.session + 1 })),
      );
    }, CLEAN_UP_MS);
    return () => clearTimeout(timer);
  }, [isKeyed, isOpen, startTransition]);

  return {
    name,
    backdropName,
    item,
    isOpen,
    isInUse,
    session,
    isPrepared,
    contentKey: isInstant ? item?.id : undefined,
    open,
    close,
  };
}

type FormSheet = Pick<ReturnType<typeof useItemSheet>, "item" | "isInUse" | "session">;

/**
 * `key` of a form that waits off the screen. `version` is what its fields start with: when that changes the waiting form
 * is built anew, but never the one somebody is typing in.
 */
export function useFormKey({ item, isInUse, session }: FormSheet, version: unknown = "") {
  const text = JSON.stringify(version) ?? "";
  const kept = useRef(text);
  if (!isInUse) kept.current = text;
  return `${session}-${item?.id}-${kept.current}`;
}
