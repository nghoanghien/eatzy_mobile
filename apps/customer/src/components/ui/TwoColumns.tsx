import React from "react";
import { View } from "react-native";

interface TwoColumnsProps {
  gap: number;
  rowGap?: number;
  children: React.ReactNode;
}

/** `grid grid-cols-2`: percentages plus a gap overflow the row on narrow phones and wrap to one column. */
export function TwoColumns({ gap, rowGap = gap, children }: TwoColumnsProps) {
  const items = React.Children.toArray(children);
  const rows: React.ReactNode[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));

  return (
    <View style={{ gap: rowGap }}>
      {rows.map((row, i) => (
        <View key={i} className="flex-row" style={{ gap }}>
          <View className="flex-1">{row[0]}</View>
          <View className="flex-1">{row[1]}</View>
        </View>
      ))}
    </View>
  );
}
