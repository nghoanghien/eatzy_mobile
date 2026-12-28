import React from "react";
import { ScrollView, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { systemConfigApi } from "@repo/api";
import {
  Columns,
  EmptyState,
  ItemSheet,
  PullToRefresh,
  ShimmerBox,
  useItemSheetHandle,
  usePageSide,
  useReload,
  useShapes,
  webTiming,
} from "@repo/app-ui";
import type { SystemParameter } from "@repo/types";
import { MotiView, Pencil, Pressable, RefreshCw } from "@repo/ui";
import { ListSkeleton, MICRO, NAV_SPACE, PageHeader, useHeaderHeight, useNavOnScroll } from "@repo/app-ui/kit";
import { ConfigForm } from "./ConfigForm";
import { aboutOf, groupsOf, valueOf } from "./config";

export function SystemConfigScreen() {
  const insets = useSafeAreaInsets();
  const paddingTop = useHeaderHeight();
  const side = usePageSide(1180);
  const onScroll = useNavOnScroll();
  const { handle, open: openForm } = useItemSheetHandle<SystemParameter>();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["admin-configs"],
    queryFn: async () => (await systemConfigApi.getAllConfigs({ size: 100 })).data?.result ?? [],
  });
  const { isReloading, reload } = useReload(refetch);
  const isWaiting = useShapes(isPending || isReloading);

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop, paddingHorizontal: side, paddingBottom: NAV_SPACE + insets.bottom }}
        refreshControl={
          <PullToRefresh
            onRefresh={reload}
            pullText="Pull to refresh"
            releaseText="Release to refresh"
            refreshingText="Refreshing"
          />
        }
      >
        {isWaiting ? (
          <ListSkeleton count={3}>
            <GroupShimmer />
          </ListSkeleton>
        ) : isError && !data ? (
          <EmptyState
            className="py-24"
            icon={RefreshCw}
            title="Could not load the settings"
            description="Check your connection and try again."
            buttonText="Try again"
            onButtonPress={() => void refetch()}
          />
        ) : (
          <Columns gap={8}>
            {groupsOf(data ?? []).map(({ id, title, icon: Icon, configs }, i) => (
              <MotiView
                key={id}
                from={{ opacity: 0, translateY: 24 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={webTiming(450, i * 70)}
                className="rounded-[32px] bg-[#ECEEF0] p-5"
              >
                <View className="mb-1 flex-row items-center gap-3">
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-[#1A1A1A]">
                    <Icon size={17} color="#FFFFFF" />
                  </View>
                  <Text className="flex-1 text-lg font-bold tracking-tight text-[#1A1A1A]">{title}</Text>
                </View>
                {configs.map((config, index) => (
                  <ConfigRow key={config.id} config={config} isFirst={index === 0} onPress={openForm} />
                ))}
              </MotiView>
            ))}
          </Columns>
        )}
      </ScrollView>
      <PageHeader title="Settings" />
      <ItemSheet handle={handle} first={null} delay={0}>
        {(sheet, formKey) =>
          sheet.isInUse && sheet.item ? <ConfigForm key={formKey} sheet={sheet} config={sheet.item} /> : null
        }
      </ItemSheet>
    </View>
  );
}

interface ConfigRowProps {
  config: SystemParameter;
  isFirst: boolean;
  onPress: (config: SystemParameter) => void;
}

const ConfigRow = React.memo(function ConfigRow({ config, isFirst, onPress }: ConfigRowProps) {
  const { configKey, configValue } = config;
  const { name } = aboutOf(configKey);
  return (
    <Pressable
      onPress={() => onPress(config)}
      accessibilityRole="button"
      accessibilityLabel={`Edit ${name}`}
      className={`flex-row items-center gap-3 py-3.5 active:opacity-60 ${isFirst ? "" : "border-t border-gray-200"}`}
    >
      <View className="flex-1">
        <Text className={MICRO}>{name}</Text>
        <Text className="mt-0.5 font-anton text-[22px] font-bold leading-[32px] text-[#1A1A1A]">
          {valueOf(configKey, configValue)}
        </Text>
      </View>
      <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
        <Pencil size={16} color="#1A1A1A" strokeWidth={2.2} />
      </View>
    </Pressable>
  );
});

function GroupShimmer() {
  return (
    <View className="rounded-[32px] bg-[#ECEEF0] p-5">
      <View className="mb-1 flex-row items-center gap-3">
        <View className="h-9 w-9 items-center justify-center rounded-full bg-white">
          <ShimmerBox className="h-4 w-4 rounded-full" />
        </View>
        <ShimmerBox className="h-5 w-32 rounded-md" />
      </View>
      {[0, 1].map((i) => (
        <View key={i} className="flex-row items-center justify-between py-3.5">
          <View className="gap-2.5">
            <ShimmerBox className="h-2.5 w-28 rounded-md" />
            <ShimmerBox className="h-6 w-16 rounded-md" />
          </View>
          <ShimmerBox className="h-10 w-10 rounded-full" />
        </View>
      ))}
    </View>
  );
}
