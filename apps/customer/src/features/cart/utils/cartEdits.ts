import type { CartItem } from "@repo/types";

/** The number wanted of each line of a cart, by the id of the line. Zero takes it out. */
export type Edits = Readonly<Record<number, number>>;

interface Waiting {
  save: (edits: Edits) => Promise<void>;
  timer?: ReturnType<typeof setTimeout>;
  /** Changed since the last time it was sent. */
  isUnsent: boolean;
  running?: Promise<void>;
}

/** The cart as it is once the server has the changes. */
export const withEdits = (items: CartItem[], edits?: Edits): CartItem[] =>
  edits
    ? items.flatMap((item) => {
        const quantity = edits[item.id] ?? item.quantity;
        if (quantity === item.quantity) return [item];
        return quantity > 0 ? [{ ...item, quantity, totalPrice: (item.totalPrice / item.quantity) * quantity }] : [];
      })
    : items;

/**
 * What somebody changes in their carts is shown at once, and sent when they have not tapped for a moment: many taps
 * are one request.
 */
export function createCartEdits(waitMs: number) {
  let state: Readonly<Record<number, Edits>> = {};
  const carts = new Map<number, Waiting>();
  const listeners = new Set<() => void>();

  const tell = (restaurantId: number, edits: Edits) => {
    const { [restaurantId]: _before, ...others } = state;
    state = Object.keys(edits).length ? { ...others, [restaurantId]: edits } : others;
    listeners.forEach((listener) => listener());
  };

  /** Done when the server has everything of this cart. */
  const flush = async (restaurantId: number): Promise<void> => {
    const cart = carts.get(restaurantId);
    if (!cart) return;
    clearTimeout(cart.timer);
    // One after the other: the last one says how the cart ends up
    while (cart.running) await cart.running;
    if (!cart.isUnsent) return;
    cart.isUnsent = false;
    const sent = state[restaurantId] ?? {};
    cart.running = cart.save(sent).finally(() => {
      cart.running = undefined;
      // Those that were changed again in the meantime are sent next
      const later = Object.entries(state[restaurantId] ?? {}).filter(([id, quantity]) => sent[Number(id)] !== quantity);
      tell(restaurantId, Object.fromEntries(later));
    });
    await cart.running;
  };

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    get: () => state,
    set(restaurantId: number, itemId: number, quantity: number, save: Waiting["save"]) {
      const cart = carts.get(restaurantId) ?? { save, isUnsent: true };
      clearTimeout(cart.timer);
      cart.save = save;
      cart.isUnsent = true;
      cart.timer = setTimeout(() => void flush(restaurantId), waitMs);
      carts.set(restaurantId, cart);
      tell(restaurantId, { ...state[restaurantId], [itemId]: quantity });
    },
    flush,
    flushAll: () => Promise.all([...carts.keys()].map(flush)),
  };
}
