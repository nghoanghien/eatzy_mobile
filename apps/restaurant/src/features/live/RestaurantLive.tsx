import { router } from "expo-router";
import { useOpenedOrder, useOrderLive, usePush, type LiveRole } from "@repo/app-ui/order-live";
import { readAccess } from "@/features/auth/access";
import { useRestaurantIdentity } from "@/features/auth/hooks/useRestaurantIdentity";
import { IN_KITCHEN, useRestaurantOrders } from "@/features/orders/hooks/useRestaurantOrders";
import { restaurantApi } from "@/services/restaurant-api";
import { describeKitchen, type KitchenState } from "./describeKitchen";

const role: LiveRole<KitchenState> = {
  app: "restaurant",
  async read() {
    const [access, store, orders] = await Promise.all([
      readAccess(),
      restaurantApi.restaurant.getMine(),
      restaurantApi.orders.list({ page: 1, size: 100, sort: "createdAt,desc", filter: IN_KITCHEN }),
    ]);
    return {
      name: store.name,
      isOpen: store.status === "OPEN",
      isKitchen: access.role === "KITCHEN",
      orders: orders.result,
    };
  },
  describe: describeKitchen,
};

/** The orders in the store on the lock screen, in the Dynamic Island and as notifications. */
export function RestaurantLive() {
  const { isStoreOpen } = useRestaurantIdentity();
  const { firstPageOrders } = useRestaurantOrders();
  const orders = firstPageOrders?.map(({ id, orderStatus }) => `${id}${orderStatus}`).join();
  // On screen the app rings and shows a new order itself
  useOrderLive(role, { trigger: `${isStoreOpen} ${orders}` });
  usePush({ register: (token) => restaurantApi.notifications.registerDevice(token), isAskedAtOnce: true });
  // The page opens the order itself. A frame later: the router follows the same link and would take this away again
  useOpenedOrder((_, orderId) =>
    requestAnimationFrame(() =>
      router.navigate({ pathname: "/orders", params: { orderId: String(orderId), at: String(Date.now()) } }),
    ),
  );
  return null;
}
