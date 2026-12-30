import React, { useCallback } from "react";
import { orderApi } from "@repo/api";
import { MoneyPage, useOrderMoney, usePeriod, type Measure } from "@repo/app-ui/money";
import { useAuthStore } from "@repo/store";
import type { OrderResponse } from "@repo/types";
import { Banknote, CreditCard, Wallet } from "@repo/ui";
import { netEarningOf, paymentOf } from "@/features/orders/driverOrder";
import { useCommissionRate } from "@/features/orders/useCommissionRate";
import type { PageProps } from "./parts";

type Params = Parameters<typeof orderApi.getMyDriverOrders>[0];
const load = async (params: Params) => (await orderApi.getMyDriverOrders(params)).data;

const MEASURES: [Measure, ...Measure[]] = [
  { id: "net", label: "Net income" },
  { id: "fees", label: "Delivery fees" },
  { id: "commission", label: "Commission" },
  { id: "cash", label: "Cash collected" },
  { id: "trips", label: "Trips", isCount: true },
];

/** Profile → Earnings: what the trips brought in, what the platform took of it and what the driver kept. */
export function EarningsPage({ onBack }: PageProps) {
  const id = useAuthStore((s) => s.user?.id);
  const rate = useCommissionRate();
  const period = usePeriod();
  const partOf = useCallback(
    (order: OrderResponse) => {
      const name = paymentOf(order.paymentMethod);
      const net = netEarningOf(order, rate);
      return {
        id: name,
        name,
        amounts: {
          net,
          fees: order.deliveryFee,
          commission: Math.max(0, order.deliveryFee - net),
          // All that the customer hands over, not only the share of the driver
          cash: name === "Cash" ? order.totalAmount : 0,
          trips: 1,
        },
      };
    },
    [rate],
  );
  const data = useOrderMoney(id, period, load, partOf);
  return (
    <MoneyPage
      shell={{ title: "Earnings", subtitle: "What your trips brought in", onBack }}
      period={period}
      data={data}
      measures={MEASURES}
      noun="trip"
      groups={{
        title: "By payment",
        icon: Wallet,
        iconOf: ({ name }) => (name === "Cash" ? Banknote : name === "Eatzy Wallet" ? Wallet : CreditCard),
      }}
      empty={{ title: "No earnings in these days", text: "Trips that you finish show up here." }}
    />
  );
}
