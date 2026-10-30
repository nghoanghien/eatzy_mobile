import React from "react";
import { BottomSheetFlashList } from "@gorhom/bottom-sheet";
import type { ListRenderItem } from "@shopify/flash-list";
import { StyleProp, ViewStyle } from "react-native";

export interface SheetListProps<T> {
  data: readonly T[] | null | undefined;
  renderItem: ListRenderItem<T>;
  keyExtractor?: (item: T, index: number) => string;
  estimatedItemSize?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
  className?: string;
  showsVerticalScrollIndicator?: boolean;
  keyboardShouldPersistTaps?: "always" | "never" | "handled";
  extraData?: any;
  ItemSeparatorComponent?: React.ComponentType<any> | null;
  ListEmptyComponent?: React.ComponentType<any> | React.ReactElement | null;
  ListHeaderComponent?: React.ComponentType<any> | React.ReactElement | null;
  ListFooterComponent?: React.ComponentType<any> | React.ReactElement | null;
}

export function SheetList<T>({
  keyboardShouldPersistTaps = "handled",
  showsVerticalScrollIndicator = false,
  ...props
}: SheetListProps<T>) {
  return (
    <BottomSheetFlashList
      keyboardShouldPersistTaps={keyboardShouldPersistTaps}
      showsVerticalScrollIndicator={showsVerticalScrollIndicator}
      {...(props as any)}
    />
  );
}

export default SheetList;
