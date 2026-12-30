import { AppState } from "react-native";
import { playCountSound } from "@repo/ui";
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cartApi } from '@repo/api';
import { getErrorMessage } from '@repo/lib';
import type { Cart, CartItem, AddToCartRequest } from '@repo/types';
import { useMemo, useCallback, useSyncExternalStore } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { sileo } from "@repo/app-ui";
import { createCartEdits, withEdits, type Edits } from '../utils/cartEdits';
import { addCartItem, toRequestItems } from '../utils/cartItems';

/** Without a tap for so long, the numbers are sent to the server. */
const QUIET_MS = 600;
const cartEdits = createCartEdits(QUIET_MS);
// Nothing runs any more once the app is in the background
AppState.addEventListener("change", (state) => {
  if (state !== "active") void cartEdits.flushAll();
});
const useCartEdits = () => useSyncExternalStore(cartEdits.subscribe, cartEdits.get);

// ======== Query Keys ========

export const cartKeys = {
  all: ['carts'] as const,
  myCarts: () => [...cartKeys.all, 'my-carts'] as const,
  forRestaurant: (restaurantId: number) => [...cartKeys.all, 'restaurant', restaurantId] as const,
};

// ======== Types ========

export interface UseCartResult {
  carts: Cart[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  /** Hard refresh */
  refresh: () => Promise<void>;
  // Computed
  totalItems: number;
  totalPrice: number;
  // Actions
  clearAllCarts: () => Promise<void>;
  deleteCart: (cartId: number) => Promise<void>;
  deleteCarts: (cartIds: number[]) => Promise<void>;
  isDeleting: boolean;
  deletingCartIds: number[];
}

export interface UseRestaurantCartResult {
  cart: Cart | null;
  cartItems: CartItem[];
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
  // Computed
  totalItems: number;
  totalPrice: number;
  // Actions
  /** Shown at once, and sent together with the taps that follow. Nothing left takes the dish out. */
  changeQuantity: (item: CartItem, by: number) => void;
  /** Sends what is still waiting. */
  saveCart: () => Promise<void>;
  clearCart: () => Promise<void>;
  // Mutation states
  isClearing: boolean;
}

// ======== Hook: Get All User Carts ========

export function useCart(): UseCartResult {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: cartKeys.myCarts(),
    queryFn: async () => {
      const response = await cartApi.getMyCarts();
      if (response.statusCode !== 200) {
        throw new Error(response.message || 'Unable to load cart');
      }
      return response.data || [];
    },
    enabled: !!user,
    staleTime: 30 * 1000, // 30 seconds
  });

  const edits = useCartEdits();
  const carts = useMemo(
    () => (query.data ?? []).map((cart) => ({ ...cart, cartItems: withEdits(cart.cartItems, edits[cart.restaurant.id]) })),
    [query.data, edits],
  );

  const totalItems = useMemo(() => {
    return carts.reduce((sum, cart) => {
      return sum + cart.cartItems.reduce((itemSum, item) => itemSum + item.quantity, 0);
    }, 0);
  }, [carts]);

  const totalPrice = useMemo(() => {
    return carts.reduce((sum, cart) => {
      return sum + cart.cartItems.reduce((itemSum, item) => itemSum + item.totalPrice, 0);
    }, 0);
  }, [carts]);

  const queryClient = useQueryClient();

  const deleteCartsMutation = useMutation({
    mutationFn: async (cartIds: number[]) => {
      for (const id of cartIds) {
        const response = await cartApi.deleteCart(id);
        if (response.statusCode !== 200) {
          throw new Error(response.message || 'Unable to delete cart');
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
    onError: (error: Error) => {
      sileo.error({
        title: "Error deleting cart",
        description: error.message || "An error occurred while deleting the cart"
      });
    }
  });

  const clearAllCarts = useCallback(async () => {
    const ids = carts.map(c => c.id);
    if (ids.length > 0) {
      await deleteCartsMutation.mutateAsync(ids);
    }
  }, [carts, deleteCartsMutation]);

  const deleteCart = useCallback(async (cartId: number) => {
    await deleteCartsMutation.mutateAsync([cartId]);
  }, [deleteCartsMutation]);

  const refresh = useCallback(async () => {
    await Promise.all([
      queryClient.resetQueries({ queryKey: cartKeys.all }),
      new Promise((resolve) => setTimeout(resolve, 800)),
    ]);
  }, [queryClient]);

  const deleteCarts = useCallback(async (cartIds: number[]) => {
    await deleteCartsMutation.mutateAsync(cartIds);
  }, [deleteCartsMutation]);

  return {
    carts,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    totalItems,
    totalPrice,
    clearAllCarts,
    deleteCart,
    deleteCarts,
    isDeleting: deleteCartsMutation.isPending,
    deletingCartIds: (deleteCartsMutation.variables as number[]) || [],
    refresh,
  };
}

// ======== Hook: Cart for Specific Restaurant ========

export function useRestaurantCart(restaurantId: number | null): UseRestaurantCartResult {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const isValidId = restaurantId !== null && restaurantId > 0;

  // Query cart for this restaurant
  const query = useQuery({
    queryKey: isValidId ? cartKeys.forRestaurant(restaurantId) : cartKeys.all,
    queryFn: async () => {
      if (!restaurantId) return null;
      const response = await cartApi.getCartForRestaurant(restaurantId);
      if (response.statusCode !== 200) {
        throw new Error(response.message || 'Unable to load cart');
      }
      return response.data;
    },
    enabled: !!user && isValidId,
    staleTime: 30 * 1000,
  });

  const cart = query.data || null;
  const edits = useCartEdits()[restaurantId ?? 0];
  const cartItems = useMemo(() => withEdits(cart?.cartItems ?? [], edits), [cart, edits]);

  // Computed values
  const totalItems = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + item.quantity, 0);
  }, [cartItems]);

  const totalPrice = useMemo(() => {
    return cartItems.reduce((sum, item) => sum + item.totalPrice, 0);
  }, [cartItems]);

  const customerId = Number(user?.id);
  const save = useCallback(
    async (changes: Edits) => {
      if (!restaurantId) return;
      const key = cartKeys.forRestaurant(restaurantId);
      const saved = queryClient.getQueryData<Cart | null>(key);
      if (!saved) return;
      const next = { ...saved, cartItems: withEdits(saved.cartItems, changes) };
      try {
        const response = await cartApi.saveOrUpdateCart({
          customer: { id: customerId },
          restaurant: { id: restaurantId },
          cartItems: toRequestItems(next.cartItems),
        });
        if (response.statusCode !== 200) throw new Error(response.message || 'Unable to update cart');
        queryClient.setQueryData(key, next);
      } catch (error) {
        sileo.error({ title: "Could not update your cart", description: getErrorMessage(error) });
      }
      await queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
    [customerId, queryClient, restaurantId],
  );

  // Clear cart mutation
  const clearCartMutation = useMutation({
    mutationFn: async () => {
      if (!cart || !restaurantId) return;
      // Sent later, it would bring the cart back
      await cartEdits.flush(restaurantId);
      const response = await cartApi.deleteCart(cart.id);
      if (response.statusCode !== 200) {
        throw new Error(response.message || 'Unable to delete cart');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
    onError: (error: Error) => {
      sileo.error({ title: "Error", description: `${error.message}` });
    },
  });

  // Action functions
  const changeQuantity = useCallback((item: CartItem, by: number) => {
    if (!restaurantId) return;
    // Not only what is on the screen: the next tap may come before the last one is drawn
    const quantity = Math.max(0, (cartEdits.get()[restaurantId]?.[item.id] ?? item.quantity) + by);
    playCountSound(quantity);
    cartEdits.set(restaurantId, item.id, quantity, save);
  }, [restaurantId, save]);

  const saveCart = useCallback(async () => {
    if (restaurantId) await cartEdits.flush(restaurantId);
  }, [restaurantId]);

  const clearCart = useCallback(async () => {
    try {
      await clearCartMutation.mutateAsync();
    } catch {
      // Error handled in mutation
    }
  }, [clearCartMutation]);

  return {
    cart,
    cartItems,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    totalItems,
    totalPrice,
    changeQuantity,
    saveCart,
    clearCart,
    isClearing: clearCartMutation.isPending,
  };
}

// ======== Hook: Add a Dish ========

/** For a page that does not show the cart, and so is not drawn again with each change of it. */
export function useAddToCart(restaurantId: number | null) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { mutateAsync } = useMutation({
    mutationFn: async ({ dishId, quantity, options }: { dishId: number; quantity: number; options?: { id: number }[] }) => {
      if (!user || !restaurantId) throw new Error('Missing user or restaurant');
      await cartEdits.flush(restaurantId);
      const cart = queryClient.getQueryData<Cart | null>(cartKeys.forRestaurant(restaurantId));
      const cartItems = withEdits(cart?.cartItems ?? [], cartEdits.get()[restaurantId]);
      const request: AddToCartRequest = {
        customer: { id: Number(user.id) },
        restaurant: { id: restaurantId },
        cartItems: addCartItem(cartItems, dishId, quantity, options),
      };

      const response = await cartApi.saveOrUpdateCart(request);
      if (response.statusCode !== 200) {
        throw new Error(response.message || 'Unable to add to cart');
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: cartKeys.all });
    },
    onError: (error: Error) => {
      sileo.error({ title: "Error", description: `${error.message}` });
    },
  });

  return useCallback(async (dishId: number, quantity: number, options?: { id: number }[]) => {
    try {
      return await mutateAsync({ dishId, quantity, options }) || null;
    } catch {
      return null;
    }
  }, [mutateAsync]);
}
