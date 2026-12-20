import React, { createContext, useContext, type ReactNode } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useIsTablet } from "@repo/app-ui";
import { MICRO, useHeaderHeight } from "@repo/app-ui/kit";

/** Below a report that is as high as the screen. */
export const REPORT_EDGE = 24;
/** It does not get lower than that. */
const LEAST = 560;

/** What the header of a tablet leaves of the screen, for a report that scrolls inside and not as a page. */
export function useReportHeight() {
  const header = useHeaderHeight();
  const { bottom } = useSafeAreaInsets();
  // One less: a rounded height could still be scrolled by a hair
  return Math.max(LEAST, Math.floor(useWindowDimensions().height - header - bottom - REPORT_EDGE) - 1);
}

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

/** What two figures need at most. In the middle of a tablet, where they would be far wider than what they say. */
export const FIGURES_WIDTH = 640;
/** Parts to choose from below them: narrower than the figures. */
export const CHOICE_WIDTH = 440;

/** In the middle of the page and no wider than `most`. On a phone as wide as the page. */
export const Centred = ({ most, children }: { most: number; children: ReactNode }) => (
  <View className="w-full self-center" style={{ maxWidth: most }}>
    {children}
  </View>
);

/** Two of them at the top of a page. */
export const Figures = ({ children }: { children: ReactNode }) => (
  <Centred most={FIGURES_WIDTH}>
    <Row>{children}</Row>
  </Centred>
);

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

interface PanelProps {
  title: string;
  aside?: ReactNode;
  /** Takes what is left of the height. */
  isTall?: boolean;
  children: ReactNode;
}

/** White card around a chart or a list. */
export function Panel({ title, aside, isTall, children }: PanelProps) {
  const isInPair = useContext(PairContext);
  return (
    <View
      className={`gap-4 rounded-[32px] border border-gray-100/60 bg-white p-5 ${isInPair || isTall ? "grow shrink" : ""}`}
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
