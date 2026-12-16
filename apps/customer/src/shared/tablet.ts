import { useIsTablet, useColumns, usePageWidth } from "@repo/app-ui";

/** Of the bar at the top of every page on a tablet, without the status bar. A phone has none. */
export const TABLET_HEADER = 72;

export const useHeaderSpace = () => (useIsTablet() ? TABLET_HEADER : 0);

/** Cards of one width in rows: how many, how wide, and the space around them. */
export function useCardGrid(least: number, most: number, phone: { columns: number; gap: number }) {
  const isTablet = useIsTablet();
  const pageWidth = usePageWidth();
  const wide = useColumns(least, most);
  const columns = isTablet ? wide : phone.columns;
  const gap = isTablet ? 16 : phone.gap;
  const side = isTablet ? 24 : 12;
  // Whole numbers: rounded up, the last card of a row that wraps would no longer fit in it
  return { columns, gap, side, cardWidth: Math.floor((pageWidth - 2 * side - (columns - 1) * gap) / columns) };
}

/** Favourites, and what stands there while they load. */
export const useFavoriteGrid = () => useCardGrid(240, 4, { columns: 2, gap: 8 });

/** Past orders, and what stands there while they load. */
export const useHistoryGrid = () => useCardGrid(320, 3, { columns: 1, gap: 10 });
