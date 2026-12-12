import React, { createContext, useContext, type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useIsTablet } from "@repo/app-ui";
import { MICRO } from "@repo/app-ui/kit";

const LOOKS = {
  gray: { back: "bg-gray-200/60", label: "text-gray-500", value: "text-[#1A1A1A]", note: "text-gray-400" },
  black: { back: "bg-[#1A1A1A]", label: "text-gray-400", value: "text-lime-400", note: "text-gray-400" },
  lime: {
    back: "border border-lime-500/20 bg-lime-500/10",
    label: "text-lime-700",
    value: "text-lime-600",
    note: "text-lime-700/60",
  },
};

interface TileProps {
  label: string;
  value: string;
  note?: string;
  look?: keyof typeof LOOKS;
  children?: ReactNode;
}

/** One figure. */
export function Tile({ label, value, note, look = "gray", children }: TileProps) {
  const tone = LOOKS[look];
  return (
    <View className={`flex-1 rounded-[32px] p-5 ${tone.back}`}>
      <Text numberOfLines={1} className={`${MICRO} ${tone.label}`}>
        {label}
      </Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.6}
        className={`mt-1 font-anton text-2xl font-black leading-[36px] tracking-tighter ${tone.value}`}
      >
        {value}
      </Text>
      {note ? (
        <Text numberOfLines={1} className={`mt-0.5 text-xs font-medium tracking-tight ${tone.note}`}>
          {note}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

export const Row = ({ children }: { children: ReactNode }) => <View className="flex-row gap-2">{children}</View>;

/** Two in a row on a phone, all of them in one on a tablet. */
export function Tiles({ children }: { children: ReactNode }) {
  const tiles = React.Children.toArray(children);
  const isTablet = useIsTablet();
  if (isTablet) return <Row>{tiles}</Row>;
  return (
    <View className="gap-2">
      {tiles.map((_tile, i) => (i % 2 === 0 ? <Row key={i}>{tiles.slice(i, i + 2)}</Row> : null))}
    </View>
  );
}

const PairContext = createContext(false);

/** Two panels next to each other on a tablet, both as high as the higher one or as `height`. */
export function Pair({ height, children }: { height?: number; children: ReactNode }) {
  const isTablet = useIsTablet();
  if (!isTablet) return <View className="gap-2">{children}</View>;
  return (
    <PairContext.Provider value>
      <View className="flex-row gap-2" style={{ height }}>
        {React.Children.map(children, (panel) => (
          <View className="flex-1">{panel}</View>
        ))}
      </View>
    </PairContext.Provider>
  );
}

/** White card around a chart or a list. */
export function Panel({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  const isInPair = useContext(PairContext);
  return (
    <View
      className={`gap-4 rounded-[32px] border border-gray-100/60 bg-white p-5 ${isInPair ? "grow shrink" : ""}`}
      style={styles.panel}
    >
      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-base font-bold tracking-tight text-gray-500">{title}</Text>
        {aside}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ panel: { boxShadow: "0 4px 25px rgba(0,0,0,0.03)" } });
