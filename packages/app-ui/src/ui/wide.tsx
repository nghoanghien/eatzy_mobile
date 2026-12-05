import React, { createContext, useContext, type ReactNode } from "react";
import { Dimensions, View, useWindowDimensions } from "react-native";

/** The shorter side of the smallest tablets. */
const TABLET = 600;
/** Beside a page, at least. */
const SIDE = 12;
/** What the menu takes away at the left of the pages, see `NavBar`. */
export const RAIL_SPACE = 104;

/** How much of the window lies left of the page. */
export const RailContext = createContext(0);

/** A tablet, whichever way it is held. Not one that shares its screen with another app and has no room left. */
export function useIsTablet() {
  const { width } = useWindowDimensions();
  const screen = Dimensions.get("screen");
  return width >= TABLET && Math.min(screen.width, screen.height) >= TABLET;
}

/** Without the menu at its left. */
export const usePageWidth = () => useWindowDimensions().width - useContext(RailContext);

/** How many columns of at least that width a page has room for. Always one on a phone. */
export function useColumns(least: number, most = 3) {
  const isTablet = useIsTablet();
  const width = usePageWidth() - 2 * SIDE;
  return isTablet ? Math.max(1, Math.min(most, Math.floor(width / least))) : 1;
}

/** Space at both sides that keeps lines short enough to read. `side` is the one on a phone. */
export function usePageSide(most: number, side = SIDE) {
  const isTablet = useIsTablet();
  const width = usePageWidth();
  return isTablet ? Math.max(side, (width - most) / 2) : side;
}

interface ColumnsProps {
  /** The narrowest a column may be. */
  least?: number;
  most?: number;
  gap?: number;
  /** On a phone, when it is another one. */
  stackGap?: number;
  children: ReactNode;
}

/** Cards below each other on a phone. A tablet deals them out to its columns, each of which ends where it ends. */
export function Columns({ least = 360, most = 2, gap = 12, stackGap = gap, children }: ColumnsProps) {
  const items = React.Children.toArray(children);
  const amount = Math.min(useColumns(least, most), items.length);
  if (amount <= 1) return <View style={{ gap: stackGap }}>{items}</View>;
  return (
    <View className="flex-row items-start" style={{ gap }}>
      {Array.from({ length: amount }, (_, at) => (
        <View key={at} className="flex-1" style={{ gap }}>
          {items.filter((_item, i) => i % amount === at)}
        </View>
      ))}
    </View>
  );
}
