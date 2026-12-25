import React, { useMemo } from "react";
import { Text, View } from "react-native";
import { Columns, useIsTablet } from "@repo/app-ui";
import { AreaChart, EndOfList, count, dateOf, shortVnd, thousands, vnd } from "@repo/app-ui/kit";
import { CheckCircle, Crown, XCircle, type LucideIcon } from "@repo/ui";
import type { FullReport, RevenueRow } from "@/services/restaurant-api/reports";
import { Pair, Panel, Tile, Tiles } from "./ReportKit";

function RevenueChart({ id, rows }: { id: string; rows: RevenueRow[] }) {
  const points = useMemo(
    () => rows.map(({ date, netRevenue }) => ({ label: dateOf(date).slice(0, 5), value: netRevenue })),
    [rows],
  );
  const other = useMemo(
    () => ({ name: "Food revenue", color: "#1A1A1A", values: rows.map(({ foodRevenue }) => foodRevenue) }),
    [rows],
  );
  return (
    <Panel title="Revenue trend">
      <AreaChart
        id={id}
        points={points}
        color="#84CC16"
        name="Net revenue"
        other={other}
        formatAxis={shortVnd}
        formatValue={vnd}
      />
    </Panel>
  );
}

const percent = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

export function OverviewReport({ data }: { data: FullReport }) {
  const { totalOrders, completedOrders, cancelledOrders } = data;
  const done = percent(completedOrders, totalOrders);
  const off = percent(cancelledOrders, totalOrders);
  const active = Math.max(0, totalOrders - completedOrders - cancelledOrders);
  return (
    <View className="gap-2">
      <Tiles>
        <Tile label="Total revenue" value={vnd(data.totalRevenue)} note="Gross revenue" />
        <Tile label="Net revenue" value={vnd(data.netRevenue)} note="After commission" />

        <Tile label="Total orders" value={thousands(totalOrders)} note={`${completedOrders} completed`} />
        <Tile
          look="black"
          label="Average rating"
          value={data.averageRating.toFixed(1)}
          note={count(data.totalReviews, "review")}
        />
      </Tiles>
      {data.topPerformingDish ? (
        <View className="flex-row items-center gap-4 rounded-[32px] border border-lime-500/20 bg-lime-500/10 p-5">
          <View className="h-11 w-11 items-center justify-center rounded-2xl bg-lime-500">
            <Crown size={20} color="#FFFFFF" />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-bold text-lime-700">Best seller</Text>
            <Text numberOfLines={2} className="mt-0.5 text-lg font-bold leading-6 tracking-tight text-[#1A1A1A]">
              {data.topPerformingDish}
            </Text>
          </View>
        </View>
      ) : null}
      <Pair>
        <RevenueChart id="overview-revenue" rows={data.revenueChart} />
        <Panel title="Order status">
          {/* What the chart is higher goes between them */}
          <View className="grow justify-between gap-4">
            <State icon={CheckCircle} ink="#16A34A" label="Completed" amount={completedOrders} share={done} />
            <State icon={XCircle} ink="#DC2626" label="Cancelled" amount={cancelledOrders} share={off} />
            <View className="h-3 flex-row gap-0.5 overflow-hidden rounded-full bg-gray-100">
              <View className="h-full bg-lime-500" style={{ width: `${done}%` }} />
              <View className="h-full bg-red-400" style={{ width: `${off}%` }} />
            </View>
            {active > 0 ? (
              <Text className="text-xs font-medium text-gray-500">{count(active, "order")} in progress</Text>
            ) : null}
            <View className="flex-row border-t border-gray-100 pt-4">
              <Small label="Average order" value={vnd(data.averageOrderValue)} />
              <Small label="Reviews" value={thousands(data.totalReviews)} />
            </View>
          </View>
        </Panel>
      </Pair>
    </View>
  );
}

interface StateProps {
  icon: LucideIcon;
  ink: string;
  label: string;
  amount: number;
  share: number;
}

const State = ({ icon: Icon, ink, label, amount, share }: StateProps) => (
  <View className="flex-row items-center gap-3">
    <View className="h-10 w-10 items-center justify-center rounded-xl border border-gray-100 bg-slate-50">
      <Icon size={18} color={ink} />
    </View>
    <View className="flex-1">
      <Text className="text-sm font-bold tracking-tight text-[#1A1A1A]">{label}</Text>
      <Text className="text-xs font-medium text-gray-400">{count(amount, "order")}</Text>
    </View>
    <Text className="font-anton text-lg font-black leading-[26px]" style={{ color: ink }}>
      {share.toFixed(1)}%
    </Text>
  </View>
);

const Small = ({ label, value }: { label: string; value: string }) => (
  <View className="flex-1 items-center">
    <Text className="text-xs font-semibold text-gray-400">{label}</Text>
    <Text className="mt-0.5 font-anton text-xl font-black leading-[30px] tracking-tighter text-[#1A1A1A]">{value}</Text>
  </View>
);

export function RevenueReport({ rows }: { rows: RevenueRow[] }) {
  const isTablet = useIsTablet();
  const sum = (key: "foodRevenue" | "commissionAmount" | "discountAmount" | "netRevenue") =>
    rows.reduce((total, row) => total + row[key], 0);
  // The last day first, and only days with something in them
  const days = rows.filter((row) => row.totalOrders > 0 || row.foodRevenue > 0).reverse();
  return (
    <View className="gap-2">
      <Tiles>
        <Tile label="Total revenue" value={vnd(sum("foodRevenue"))} />
        <Tile label="Net received" value={vnd(sum("netRevenue"))} look="lime" />

        <Tile label="Commission" value={vnd(sum("commissionAmount"))} />
        <Tile label="Discounts" value={vnd(sum("discountAmount"))} />
      </Tiles>
      <View className={isTablet ? "mt-1.5" : ""}>
        <RevenueChart id="daily-revenue" rows={rows} />
      </View>
      <Panel title="Day by day">
        <View className="gap-3">
          <Columns least={300} most={3} stackGap={7}>
            {days.map((row) => (
              <View key={row.date} className="gap-2 rounded-[28px] bg-gray-200/50 p-5">
                <View className="mb-1 flex-row items-center justify-between">
                  <Text className="text-[15px] font-bold text-[#1A1A1A]">{dateOf(row.date)}</Text>
                  <Text className="text-xs font-semibold text-gray-400">{count(row.totalOrders, "order")}</Text>
                </View>
                <Line label="Food revenue" value={vnd(row.foodRevenue)} />
                <Line label="Commission" value={vnd(row.commissionAmount)} tone="text-gray-500" />
                <Line
                  label="Discounts"
                  value={row.discountAmount > 0 ? `-${vnd(row.discountAmount)}` : vnd(0)}
                  tone={row.discountAmount > 0 ? "text-red-500" : "text-gray-500"}
                />
                <View className="my-1 h-px bg-gray-300/40" />
                <View className="flex-row items-center justify-between">
                  <Text className="text-sm font-bold text-gray-500">Net received</Text>
                  <Text className="font-anton text-xl leading-[30px] tracking-tighter text-lime-600">
                    {vnd(row.netRevenue)}
                  </Text>
                </View>
              </View>
            ))}
          </Columns>
          <EndOfList text={count(days.length, "day")} />
        </View>
      </Panel>
    </View>
  );
}

const Line = ({ label, value, tone = "text-[#1A1A1A]" }: { label: string; value: string; tone?: string }) => (
  <View className="flex-row items-center justify-between">
    <Text className="text-sm font-medium tracking-tight text-gray-400">{label}</Text>
    <Text className={`text-sm font-bold tracking-tight ${tone}`}>{value}</Text>
  </View>
);
