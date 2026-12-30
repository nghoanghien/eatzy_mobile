import React from "react";
import { MoneyPage, usePeriod, type Measure } from "@repo/app-ui/money";
import { UtensilsCrossed } from "@repo/ui";
import { useStoreMoney } from "./useStoreMoney";

const MEASURES: [Measure, ...Measure[]] = [
  { id: "net", label: "Net income" },
  { id: "revenue", label: "Revenue" },
  { id: "commission", label: "Commission" },
  { id: "orders", label: "Orders", isCount: true },
];

/** Order history → Earnings: what the food sold for, what the platform took of it and what the store kept. */
export function EarningsPage({ onBack }: { onBack: () => void }) {
  const period = usePeriod();
  const data = useStoreMoney(period);
  return (
    <MoneyPage
      shell={{ title: "Earnings", subtitle: "What your orders brought in", onBack }}
      period={period}
      data={data}
      measures={MEASURES}
      noun="order"
      groups={{ title: "Food sales by dish", icon: UtensilsCrossed, measure: "sales", describe: (n) => `${n} sold` }}
      empty={{ title: "No earnings in these days", text: "Orders that were delivered show up here." }}
    />
  );
}
