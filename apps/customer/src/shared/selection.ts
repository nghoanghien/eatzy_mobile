import { useSyncExternalStore } from "react";

/**
 * What is picked in a list. Kept outside of React, so that a tap renders the one card that was tapped: with the picked
 * ones in the state of the list, every card of it was rendered before the first one changed its colour.
 */
export function createSelection<Id>() {
  let ids: ReadonlySet<Id> = new Set();
  const listeners = new Set<() => void>();
  const set = (next: ReadonlySet<Id>) => {
    ids = next;
    listeners.forEach((listener) => listener());
  };
  return {
    get: () => ids,
    clear: () => {
      if (ids.size > 0) set(new Set());
    },
    toggle: (id: Id) => {
      const next = new Set(ids);
      if (!next.delete(id)) next.add(id);
      set(next);
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export type Selection<Id> = ReturnType<typeof createSelection<Id>>;

export const useIsSelected = <Id>(selection: Selection<Id>, id: Id) =>
  useSyncExternalStore(selection.subscribe, () => selection.get().has(id));

export const useSelectedCount = <Id>(selection: Selection<Id>) =>
  useSyncExternalStore(selection.subscribe, () => selection.get().size);

/** The one of a few that is picked, kept outside of React for the same reason. */
export function createChoice<T>(first: T) {
  let value = first;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next: T) => {
      if (next === value) return;
      value = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

export type Choice<T> = ReturnType<typeof createChoice<T>>;

export const useChoice = <T>(choice: Choice<T>) => useSyncExternalStore(choice.subscribe, choice.get);
