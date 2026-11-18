import React from "react";
import { ScrollView, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { systemConfigApi } from "@repo/api";
import { EmptyState, PullToRefresh, useItemSheet, webTiming } from "@repo/app-ui";
import type { SystemParameter } from "@repo/types";
import { MotiView, Pencil, Pressable, RefreshCw } from "@repo/ui";
import { ListSkeleton, NAV_SPACE } from "@/components/ListPage";
import { PageHeader, useHeaderHeight } from "@/components/PageHeader";
import { useNavOnScroll } from "@/hooks/useNavOnScroll";
import { dateOf } from "@/shared/format";
import { ConfigForm } from "./ConfigForm";
import { aboutOf, groupsOf, valueOf } from "./config";

export function SystemConfigScreen() {
  const insets = useSafeAreaInsets();
  const paddingTop = useHeaderHeight();
  const onScroll = useNavOnScroll();
  const form = useItemSheet<SystemParameter>(null, 0);
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["admin-configs"],
    queryFn: async () => (await systemConfigApi.getAllConfigs({ size: 100 })).data?.result ?? [],
  });

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop, paddingHorizontal: 16, paddingBottom: NAV_SPACE + insets.bottom }}
        refreshControl={
          <PullToRefresh
            onRefresh={refetch}
            pullText="Kéo để làm mới"
            releaseText="Thả để làm mới"
            refreshingText="Đang làm mới"
          />
        }
      >
        {isPending ? (
          <ListSkeleton count={4} />
        ) : isError && !data ? (
          <EmptyState
            className="py-24"
            icon={RefreshCw}
            title="Không tải được cấu hình"
            description="Kiểm tra kết nối mạng rồi thử lại."
            buttonText="Thử lại"
            onButtonPress={() => void refetch()}
          />
        ) : (
          <View className="gap-4">
            {groupsOf(data ?? []).map(({ id, title, icon: Icon, configs }, i) => (
              <MotiView
                key={id}
                from={{ opacity: 0, translateY: 24 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={webTiming(450, i * 70)}
                className="rounded-[32px] bg-white p-5"
                style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}
              >
                <View className="mb-2 flex-row items-center gap-3">
                  <View className="h-11 w-11 items-center justify-center rounded-2xl bg-lime-100">
                    <Icon size={20} color="#4D7C0F" strokeWidth={2.3} />
                  </View>
                  <Text className="flex-1 font-anton text-xl leading-[30px] text-[#1A1A1A]">{title}</Text>
                  <Text className="text-xs font-semibold text-gray-400">{configs.length} mục</Text>
                </View>
                {configs.map((config, index) => (
                  <ConfigRow key={config.id} config={config} isFirst={index === 0} onPress={form.open} />
                ))}
              </MotiView>
            ))}
          </View>
        )}
      </ScrollView>
      <PageHeader title="Cấu hình" note={data ? `${data.length} tham số hệ thống` : "Đang tải..."} />
      {form.isInUse && form.item ? (
        <ConfigForm key={`${form.session}-${form.item.id}`} sheet={form} config={form.item} />
      ) : null}
    </View>
  );
}

interface ConfigRowProps {
  config: SystemParameter;
  isFirst: boolean;
  onPress: (config: SystemParameter) => void;
}

const ConfigRow = React.memo(function ConfigRow({ config, isFirst, onPress }: ConfigRowProps) {
  const { configKey, configValue, description, updatedAt } = config;
  const { name } = aboutOf(configKey);
  return (
    <Pressable
      onPress={() => onPress(config)}
      accessibilityRole="button"
      accessibilityLabel={`Sửa ${name}`}
      className={`flex-row items-center gap-3 py-4 active:opacity-60 ${isFirst ? "" : "border-t border-gray-100"}`}
    >
      <View className="flex-1">
        <Text className="text-[15px] font-bold text-gray-900">{name}</Text>
        <Text className="mt-0.5 font-anton text-[22px] leading-[32px] text-lime-700">
          {valueOf(configKey, configValue)}
        </Text>
        {description ? (
          <Text numberOfLines={2} className="mt-0.5 text-xs font-medium leading-[17px] text-gray-500">
            {description}
          </Text>
        ) : null}
        <Text className="mt-1.5 text-[10px] font-semibold leading-[15px] text-gray-400">
          {configKey}
          {"\n"}Cập nhật {dateOf(updatedAt)}
        </Text>
      </View>
      <View className="h-10 w-10 items-center justify-center rounded-2xl bg-gray-50">
        <Pencil size={16} color="#1A1A1A" strokeWidth={2.3} />
      </View>
    </Pressable>
  );
});
