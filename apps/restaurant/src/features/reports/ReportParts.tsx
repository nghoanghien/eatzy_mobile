import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { formatVnd } from "@repo/lib";
export const money = (value: number | null | undefined) =>
  value == null ? "Chưa có dữ liệu" : formatVnd(value);
export const metric = (value: number | null | undefined, suffix = "") =>
  value == null
    ? "Chưa có dữ liệu"
    : `${Math.round(value * 100) / 100}${suffix}`;
export function FinanceChoices<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontWeight: "700" }}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
      >
        {options.map((option) => (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: value === option.value }}
            onPress={() => onChange(option.value)}
            style={{
              padding: 12,
              backgroundColor: value === option.value ? "#bef264" : "#e5e7eb",
              borderRadius: 12,
            }}
          >
            <Text>{option.label}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
export function CountChart({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; count: number }[];
}) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  return (
    <View style={{ gap: 10 }}>
      <Text style={{ fontSize: 18, fontWeight: "700" }}>{title}</Text>
      {!total && <Text>Chưa có đơn trong kỳ.</Text>}
      {rows.map((row) => (
        <View
          key={row.label}
          accessible
          accessibilityLabel={`${row.label}: ${row.count} đơn`}
          style={{ gap: 4 }}
        >
          <Text>{`${row.label}: ${row.count}`}</Text>
          <View
            style={{ height: 8, backgroundColor: "#e5e7eb", borderRadius: 4 }}
          >
            <View
              style={{
                height: 8,
                width: `${total ? (row.count * 100) / total : 0}%`,
                backgroundColor: "#65a30d",
                borderRadius: 4,
              }}
            />
          </View>
        </View>
      ))}
    </View>
  );
}
