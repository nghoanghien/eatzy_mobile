import React from "react";
import { orderApi } from "@repo/api";
import type { SubPageShell } from "@repo/app-ui";
import { MoneyPage, useOrderMoney, usePeriod } from "@repo/app-ui/money";
import type { OrderResponse } from "@repo/types";
import { Store } from "@repo/ui";
import { useAuth } from "@/features/auth/hooks/useAuth";

type Params = Parameters<typeof orderApi.getMyCustomerOrders>[0];
const load = async (params: Params) => (await orderApi.getMyCustomerOrders(params)).data;
const partOf = ({ restaurant, totalAmount }: OrderResponse) => ({
  id: String(restaurant.id),
  name: restaurant.name,
  photo: restaurant.imageUrl,
  amounts: { spent: totalAmount },
});

/** Profile → Spending. */
export function SpendingSection({ shell }: { shell: SubPageShell }) {
  const { user } = useAuth();
  const period = usePeriod();
  const data = useOrderMoney(user?.id, period, load, partOf);
  return (
    <MoneyPage
      shell={shell}
      period={period}
      data={data}
      measures={[{ id: "spent", label: "Spent" }]}
      noun="order"
      groups={{ title: "By restaurant", icon: Store }}
      empty={{ title: "No spending in these days", text: "Orders that were delivered show up here." }}
    />
  );
}
