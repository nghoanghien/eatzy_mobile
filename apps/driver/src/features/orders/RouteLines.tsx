import React, { type ReactNode } from "react";
import { Text, View } from "react-native";
import type { OrderResponse } from "@repo/types";
import { MapPin } from "@repo/ui";

const Dots = ({ count }: { count: number }) => (
  <View className="items-center gap-[5px] opacity-60">
    {Array.from({ length: count }, (_, i) => (
      <View key={i} className="h-1 w-1 rounded-full bg-slate-300" />
    ))}
  </View>
);

const Badge = ({ color, children }: { color: string; children: ReactNode }) => (
  <View
    className={`h-7 w-7 items-center justify-center rounded-full ${color}`}
    style={{ boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)" }}
  >
    {children}
  </View>
);

const Place = ({ name, address, lines }: { name: string; address: string; lines: number }) => (
  <>
    <Text className="text-base font-bold leading-[21px] tracking-tight text-[#1A1A1A]">{name}</Text>
    <Text numberOfLines={lines} className="mt-0.5 text-sm font-medium leading-[19px] tracking-tight text-gray-400">
      {address}
    </Text>
  </>
);

interface RouteLinesProps {
  order: OrderResponse;
  lines?: number;
  /** Only where the driver has to go next. */
  only?: "store" | "customer";
}

/** From the store to the customer, one below the other with a dotted line in between. */
export function RouteLines({ order, lines = 2, only }: RouteLinesProps) {
  return (
    <View>
      {only === "customer" ? null : (
        <View className="flex-row gap-3">
          <View className="items-center">
            <Badge color="bg-lime-500">
              <View className="h-3 w-3 rounded-full bg-white" />
            </Badge>
            {only ? null : (
              <View className="flex-1 overflow-hidden pt-1.5">
                <Dots count={8} />
              </View>
            )}
          </View>
          <View className={`flex-1 pt-0.5 ${only ? "" : "pb-3"}`}>
            <Place
              name={order.restaurant?.name ?? "The store"}
              address={order.restaurant?.address ?? "No address"}
              lines={lines}
            />
          </View>
        </View>
      )}
      {only === "store" ? null : (
        <View className="flex-row gap-3">
          <View className="items-center">
            {only ? null : (
              <View className="pb-1.5">
                <Dots count={1} />
              </View>
            )}
            <Badge color="bg-red-500">
              <MapPin size={14} color="#FFFFFF" />
            </Badge>
          </View>
          <View className={`flex-1 ${only ? "pt-0.5" : "pt-2.5"}`}>
            <Place name="Drop-off" address={order.deliveryAddress} lines={lines} />
          </View>
        </View>
      )}
    </View>
  );
}
