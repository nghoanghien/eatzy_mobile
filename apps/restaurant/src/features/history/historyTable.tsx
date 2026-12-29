import React from "react";
import { Lines, Pill, count, dateOf, timeOf, vnd, type TableColumn } from "@repo/app-ui/kit";
import type { RestaurantOrder } from "@/features/orders/types/order.types";
import { shortAddress } from "@/features/orders/components/OrderRow";

const PAYMENTS: Record<string, string> = {
  COD: "Cash",
  CASH: "Cash",
  VNPAY: "VNPay",
  SEPAY: "Bank transfer",
  WALLET: "Eatzy Wallet",
};
const PAID: Record<string, string> = { PAID: "Paid", PENDING: "Outstanding", REFUNDED: "Refunded", FAILED: "Failed" };

const isDone = ({ rawOrderStatus }: RestaurantOrder) => rawOrderStatus === "DELIVERED";

/** For a tablet. */
export const HISTORY_COLUMNS: TableColumn<RestaurantOrder>[] = [
  {
    id: "order",
    label: "Order",
    flex: 1.25,
    cell: ({ code, createdAt }) => (
      <Lines title={`#${code}`} note={`${timeOf(createdAt)} · ${dateOf(createdAt).slice(0, 5)}`} />
    ),
  },
  {
    id: "customer",
    label: "Customer",
    flex: 2,
    cell: ({ customer, deliveryLocation }) => (
      <Lines title={customer.name || "Guest"} note={shortAddress(deliveryLocation.address)} />
    ),
  },
  {
    id: "items",
    label: "Dishes",
    flex: 2,
    isExtra: true,
    cell: ({ items }) => (
      <Lines
        title={count(
          items.reduce((sum, { quantity }) => sum + quantity, 0),
          "dish",
          "dishes",
        )}
        note={items.map(({ quantity, name }) => `${quantity}x ${name}`).join(", ")}
      />
    ),
  },
  {
    id: "payment",
    label: "Payment",
    flex: 1.15,
    cell: ({ paymentMethod = "", paymentStatus = "" }) => (
      <Lines
        title={PAYMENTS[paymentMethod.toUpperCase()] ?? (paymentMethod || "--")}
        note={PAID[paymentStatus.toUpperCase()]}
      />
    ),
  },
  {
    id: "total",
    label: "Total",
    flex: 1.1,
    align: "right",
    cell: ({ total }) => <Lines align="right" title={vnd(total)} look="text-gray-500" />,
  },
  {
    id: "net",
    label: "You earn",
    flex: 1.15,
    align: "right",
    cell: (order) => {
      const { restaurantNetEarning: net } = order;
      if (!isDone(order)) return <Lines align="right" title="--" look="text-gray-300" />;
      return <Lines align="right" title={net === null ? "Pending" : vnd(net)} look="text-lime-600" />;
    },
  },
  {
    id: "status",
    label: "Status",
    flex: 1.15,
    shape: "pill",
    cell: (order) =>
      isDone(order) ? (
        <Pill label="Delivered" tone="green" />
      ) : (
        <Pill label={order.rawOrderStatus === "REJECTED" ? "Rejected" : "Cancelled"} tone="red" />
      ),
  },
];
