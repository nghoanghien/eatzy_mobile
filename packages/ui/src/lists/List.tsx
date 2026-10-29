import React, { forwardRef, useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { FlashList, type ContentStyle } from "@shopify/flash-list";
import { Inbox } from "../icons";
import { Button } from "../primitives/Button";
import { LoadingSpinner } from "../feedback/LoadingSpinner";
import type { ListProps } from "./types";

function ListInner<T>(
  props: ListProps<T>,
  ref: React.ForwardedRef<FlashList<T>>
): React.ReactElement {
  const {
    data,
    keyExtractor,
    estimatedItemSize = 80,
    isLoading = false,
    renderSkeleton,
    skeletonCount = 4,
    bottomSpacing,
    contentContainerStyle,
    horizontal = false,
    showsHorizontalScrollIndicator,
    showsVerticalScrollIndicator,
    emptyTitle,
    emptyDescription,
    emptyIcon,
    emptyAction,
    ListEmptyComponent,
    ListHeaderComponent,
    ListFooterComponent,
    ...rest
  } = props;

  // Compute sensible bottom spacing: default 24px for vertical lists, 0 for horizontal
  const resolvedBottomSpacing = bottomSpacing ?? (horizontal ? 0 : 24);

  const mergedContentContainerStyle = useMemo<ContentStyle>(() => {
    if (!resolvedBottomSpacing) {
      return contentContainerStyle ?? {};
    }
    const base = contentContainerStyle ? StyleSheet.flatten(contentContainerStyle) : {};
    return {
      ...base,
      paddingBottom: ((base as any)?.paddingBottom ?? 0) + resolvedBottomSpacing,
    };
  }, [contentContainerStyle, resolvedBottomSpacing]);

  // Compute indicator visibility: defaults to false if not explicitly set
  const resolvedShowsHorizontal = showsHorizontalScrollIndicator ?? false;
  const resolvedShowsVertical = showsVerticalScrollIndicator ?? false;

  // Initial Skeleton Loading State
  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, mergedContentContainerStyle]}>
        {ListHeaderComponent ? (
          typeof ListHeaderComponent === "function" ? (
            <ListHeaderComponent />
          ) : (
            ListHeaderComponent
          )
        ) : null}

        {renderSkeleton ? (
          <View style={styles.skeletonWrapper}>
            {Array.from({ length: skeletonCount }).map((_, idx) => (
              <React.Fragment key={`skeleton-${idx}`}>
                {renderSkeleton()}
              </React.Fragment>
            ))}
          </View>
        ) : (
          <View style={styles.spinnerWrapper}>
            <LoadingSpinner size={32} color="#84CC16" />
          </View>
        )}

        {ListFooterComponent ? (
          typeof ListFooterComponent === "function" ? (
            <ListFooterComponent />
          ) : (
            ListFooterComponent
          )
        ) : null}
      </View>
    );
  }

  // Render Empty State Component
  const renderEmptyComponent = () => {
    if (ListEmptyComponent) {
      return typeof ListEmptyComponent === "function" ? (
        <ListEmptyComponent />
      ) : (
        ListEmptyComponent
      );
    }

    if (emptyTitle || emptyDescription || emptyAction) {
      return (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrapper}>
            {emptyIcon || <Inbox size={36} color="#A1A1AA" />}
          </View>
          {emptyTitle ? (
            <Text style={styles.emptyTitle}>{emptyTitle}</Text>
          ) : null}
          {emptyDescription ? (
            <Text style={styles.emptyDescription}>{emptyDescription}</Text>
          ) : null}
          {emptyAction ? (
            <View style={styles.emptyActionWrapper}>
              <Button
                variant="primary"
                size="sm"
                onPress={emptyAction.onPress}
              >
                {emptyAction.label}
              </Button>
            </View>
          ) : null}
        </View>
      );
    }

    return null;
  };

  return (
    <FlashList<T>
      ref={ref}
      data={data}
      keyExtractor={keyExtractor}
      estimatedItemSize={estimatedItemSize}
      horizontal={horizontal}
      showsHorizontalScrollIndicator={resolvedShowsHorizontal}
      showsVerticalScrollIndicator={resolvedShowsVertical}
      contentContainerStyle={mergedContentContainerStyle}
      ListEmptyComponent={renderEmptyComponent}
      ListHeaderComponent={ListHeaderComponent}
      ListFooterComponent={ListFooterComponent}
      {...rest}
    />
  );
}

export const List = forwardRef(ListInner) as <T>(
  props: ListProps<T> & { ref?: React.ForwardedRef<FlashList<T>> }
) => React.ReactElement;

const styles = StyleSheet.create({
  loadingContainer: {
    flexGrow: 1,
  },
  skeletonWrapper: {
    gap: 12,
  },
  spinnerWrapper: {
    paddingVertical: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyContainer: {
    paddingVertical: 48,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#18181B",
    borderWidth: 1,
    borderColor: "#27272A",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 6,
  },
  emptyDescription: {
    color: "#A1A1AA",
    fontSize: 13,
    textAlign: "center",
    lineHeight: 18,
    maxWidth: 280,
  },
  emptyActionWrapper: {
    marginTop: 16,
  },
});
