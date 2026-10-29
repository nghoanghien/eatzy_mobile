import { useMemo } from "react";

export type SectionListItem<THeader, TItem> =
  | { type: "header"; header: THeader; id: string; sectionIndex: number }
  | { type: "item"; item: TItem; id: string; sectionIndex: number; itemIndex: number };

export interface ListSection<THeader, TItem> {
  header: THeader;
  data: TItem[];
  id?: string;
}

/**
 * flattenSections
 *
 * Flattens grouped sections (e.g. Menu categories with dishes) into a 1D array
 * with header items and computes stickyHeaderIndices for FlashList.
 *
 * Uses `getItemType={(item) => item.type}` in FlashList for maximum recycling performance.
 */
export function flattenSections<THeader, TItem>(
  sections: ListSection<THeader, TItem>[],
  headerKeyExtractor?: (header: THeader, index: number) => string,
  itemKeyExtractor?: (item: TItem, index: number) => string
): {
  items: SectionListItem<THeader, TItem>[];
  stickyHeaderIndices: number[];
} {
  const items: SectionListItem<THeader, TItem>[] = [];
  const stickyHeaderIndices: number[] = [];

  sections.forEach((section, sIndex) => {
    const headerId = headerKeyExtractor
      ? headerKeyExtractor(section.header, sIndex)
      : (section.id ?? `section-header-${sIndex}`);

    stickyHeaderIndices.push(items.length);
    items.push({
      type: "header",
      header: section.header,
      id: headerId,
      sectionIndex: sIndex,
    });

    section.data.forEach((item, iIndex) => {
      const itemId = itemKeyExtractor
        ? itemKeyExtractor(item, iIndex)
        : ((item as any)?.id ?? `${headerId}-item-${iIndex}`);

      items.push({
        type: "item",
        item,
        id: itemId,
        sectionIndex: sIndex,
        itemIndex: iIndex,
      });
    });
  });

  return { items, stickyHeaderIndices };
}

/**
 * useFlattenSections
 *
 * React hook version of flattenSections memoized on sections reference.
 */
export function useFlattenSections<THeader, TItem>(
  sections: ListSection<THeader, TItem>[],
  headerKeyExtractor?: (header: THeader, index: number) => string,
  itemKeyExtractor?: (item: TItem, index: number) => string
) {
  return useMemo(
    () => flattenSections(sections, headerKeyExtractor, itemKeyExtractor),
    [sections, headerKeyExtractor, itemKeyExtractor]
  );
}
