import React, { useCallback, useImperativeHandle, useRef, type MutableRefObject, type ReactNode } from "react";
import { useFormKey, useItemSheet } from "../hooks/useItemSheet";

type Open<T> = (next: T) => void;
type Handle<T> = MutableRefObject<Open<T> | null>;

/** For the page of an `ItemSheet`: `open` stays the same function, and calling it does not render the page. */
export function useItemSheetHandle<T>() {
  const handle: Handle<T> = useRef<Open<T> | null>(null);
  const open = useCallback<Open<T>>((next) => handle.current?.(next), []);
  return { handle, open };
}

interface ItemSheetProps<T extends { id: string | number }> {
  handle: Handle<T>;
  /** These are explained at `useItemSheet`. */
  first: T | null | undefined;
  delay: number;
  isKeyed?: boolean;
  isInstant?: boolean;
  /** What the fields of a form start with, see `useFormKey`. */
  version?: unknown;
  children: (sheet: ReturnType<typeof useItemSheet<T>>, formKey: string) => ReactNode;
}

/**
 * Holds the state of `useItemSheet` apart from the page. With the state in the page, each tap renders the whole list
 * behind the sheet once more before the sheet can start to move.
 */
export function ItemSheet<T extends { id: string | number }>({
  handle,
  first,
  delay,
  isKeyed,
  isInstant,
  version,
  children,
}: ItemSheetProps<T>) {
  const sheet = useItemSheet(first, delay, { isKeyed, isInstant });
  const formKey = useFormKey(sheet, version);
  const { open } = sheet;
  useImperativeHandle(handle, () => open, [open]);
  return <>{children(sheet, formKey)}</>;
}
