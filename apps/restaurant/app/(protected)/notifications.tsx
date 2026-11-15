import React, { useEffect, useRef, useState } from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { List, Button, ChevronLeft } from "@repo/ui";
import { getErrorMessage } from "@repo/lib";
import { useRestaurantInbox } from "../../src/features/notifications/useRestaurantInbox";
import { silenceRestaurantAlerts } from "../../src/features/sync/alerts";
import type { InboxItem } from "../../src/services/restaurant-api/notifications";

export default function RestaurantNotificationsRoute() {
  const inbox = useRestaurantInbox();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const lock = useRef(false);
  const mounted = useRef(true);
  const entered = useRef(false);
  const run = async (work: () => Promise<void>) => {
    if (lock.current || !inbox.current()) return;
    lock.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await work();
    } catch (failure) {
      if (
        mounted.current &&
        inbox.current() &&
        !(failure instanceof Error && failure.name === "CanceledError")
      )
        setError(getErrorMessage(failure));
    } finally {
      lock.current = false;
      if (mounted.current && inbox.current()) setBusy(false);
    }
  };
  useEffect(() => {
    mounted.current = true;
    if (inbox.available && !entered.current) {
      entered.current = true;
      void run(inbox.markAllRead);
    }
    return () => {
      mounted.current = false;
    };
  }, []);
  if (!inbox.available)
    return (
      <SafeAreaView
        style={{ flex: 1, padding: 20, gap: 16, backgroundColor: "#f3f4f6" }}
      >
        <Button variant="secondary" onPress={() => router.back()}>
          Quay lại
        </Button>
        <Text style={{ fontSize: 24, fontWeight: "700" }}>Thông báo</Text>
        <Text>
          Lịch sử thông báo chưa khả dụng. Đơn mới vẫn được cập nhật trên màn
          hình bếp khi ứng dụng đang hoạt động.
        </Text>
      </SafeAreaView>
    );
  const open = (item: InboxItem) => {
    void run(async () => {
      await inbox.markRead(item.id);
      if (
        mounted.current &&
        inbox.current() &&
        item.notification.orderId !== undefined
      ) {
        silenceRestaurantAlerts();
        router.push({
          pathname: "/orders",
          params: { orderId: String(item.notification.orderId) },
        });
      }
    });
  };
  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F7]" edges={["top", "bottom"]}>
      <View className="p-5 flex-row items-center gap-3">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại"
          onPress={() => router.back()}
          className="p-2"
        >
          <ChevronLeft size={24} color="#111827" />
        </Pressable>
        <Text className="text-2xl font-bold text-gray-900 flex-1">
          Thông báo
        </Text>
        {busy && <ActivityIndicator color="#111827" />}
      </View>
      <View className="px-5 pb-3 gap-2">
        <Text className="text-xs text-gray-600">
          Đã tải {inbox.items.length} mục
          {inbox.hasNextPage ? ", còn trang sau" : ""} · {inbox.unread} chưa đọc
          trong dữ liệu đã tải
        </Text>
        <Button
          disabled={busy}
          onPress={() => {
            void run(inbox.markAllRead);
          }}
        >
          Đánh dấu tất cả đã đọc
        </Button>
        {(error || inbox.isError) && (
          <Text accessibilityRole="alert" className="text-red-700">
            {error ?? getErrorMessage(inbox.error)}
          </Text>
        )}
        {inbox.isError && (
          <Button
            disabled={busy}
            variant="secondary"
            onPress={() => {
              void inbox.refetch();
            }}
          >
            Thử tải lại
          </Button>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <List
          data={inbox.items}
          keyExtractor={(item) => String(item.notification.notificationId)}
          estimatedItemSize={120}
          extraData={busy}
          isLoading={inbox.isLoading}
          refreshing={inbox.isRefetching && !inbox.isFetchingNextPage}
          onRefresh={inbox.refetch}
          renderItem={({ item }) => (
            <Pressable
              disabled={busy}
              onPress={() => open(item)}
              className="mx-5 mb-3 p-4 bg-white rounded-3xl gap-2"
            >
              <Text className="font-bold text-gray-900">
                {item.notification.title ?? item.notification.type}
              </Text>
              <Text className="text-gray-700">{item.notification.message}</Text>
              <Text className="text-xs text-gray-500">
                {new Date(item.createdAt).toLocaleString("vi-VN")} ·{" "}
                {item.readAt === null ? "Chưa đọc" : "Đã đọc"}
              </Text>
              {item.notification.orderId !== undefined && (
                <Text className="text-blue-700">
                  Xem đơn #{item.notification.orderId}
                </Text>
              )}
            </Pressable>
          )}
          ListEmptyComponent={
            <View className="p-8">
              <Text className="text-gray-600">
                {inbox.isError
                  ? "Chưa tải được thông báo."
                  : "Chưa có thông báo."}
              </Text>
            </View>
          }
          ListFooterComponent={
            inbox.hasNextPage ? (
              <View className="px-5 pb-5">
                <Button
                  disabled={busy || inbox.isFetching}
                  onPress={() => {
                    void inbox.fetchNextPage();
                  }}
                >
                  {inbox.isFetchingNextPage
                    ? "Đang tải…"
                    : "Tải thêm thông báo"}
                </Button>
              </View>
            ) : (
              <View className="p-5" />
            )
          }
        />
      </View>
    </SafeAreaView>
  );
}
