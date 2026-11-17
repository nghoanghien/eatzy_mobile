import type { Restaurant } from "@repo/types";

/** A store, or the empty one that a new store starts from. */
export type StoreRow = Restaurant | { id: 0 };

export const NEW_STORE: StoreRow = { id: 0 };

export const isStore = (row: StoreRow): row is Restaurant => row.id !== 0;
