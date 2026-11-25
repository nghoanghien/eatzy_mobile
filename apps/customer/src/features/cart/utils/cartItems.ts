import type { AddToCartRequest, CartItem } from "@repo/types";

type RequestItems = AddToCartRequest["cartItems"];

/** The lines of the cart the way the server wants them back. */
export const toRequestItems = (cartItems: CartItem[]): RequestItems =>
  cartItems.map((item) => ({
    id: item.id,
    dish: { id: item.dish.id },
    quantity: item.quantity,
    cartItemOptions: item.cartItemOptions?.map((option) => ({
      id: option.id,
      menuOption: { id: option.menuOption.id },
    })),
  }));

/** The same dish with other options is a line of its own. */
export function addCartItem(
  cartItems: CartItem[],
  dishId: number,
  quantity: number,
  options: { id: number }[] = [],
): RequestItems {
  const chosen = [...new Set(options.map((option) => option.id))];
  const items = toRequestItems(cartItems);
  const same = items.find((item) => {
    const ids = new Set(item.cartItemOptions?.map((option) => option.menuOption.id));
    return item.dish.id === dishId && ids.size === chosen.length && chosen.every((id) => ids.has(id));
  });
  if (same) same.quantity += quantity;
  else items.push({ dish: { id: dishId }, quantity, cartItemOptions: chosen.map((id) => ({ menuOption: { id } })) });
  return items;
}
