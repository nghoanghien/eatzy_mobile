import React, { useRef, useState } from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { SwipeToConfirm, toast } from "@repo/ui";
import { getErrorMessage } from "@repo/lib";
import {
  restaurantApi,
  restaurantConfig,
  restaurantSession,
} from "../../../services/restaurant-api";
import { useRestaurantSession } from "../hooks/useRestaurantSession";
import { useRestaurantIdentity } from "../hooks/useRestaurantIdentity";
import { RestaurantBottomNav } from "../../navigation";

export function RestaurantSessionPanel() {
  const session = useRestaurantSession();
  const { restaurant, isError, refetch } = useRestaurantIdentity();
  const account = useQuery({
    queryKey: ["auth-restaurant", session.epoch, session.user?.id, "account"],
    queryFn: ({ signal }) => restaurantSession.account(signal),
    enabled: session.status === "authenticated",
    retry: false,
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const logout = async () => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      await restaurantApi.auth.logout();
    } catch (error) {
      // Identity has already been removed; a canceled old session must not
      // emit a toast over a newly logged-in account.
      if (error instanceof Error && error.name !== "CanceledError")
        toast.error(getErrorMessage(error));
    } finally {
      busy.current = false;
    }
  };
  return (
    <SafeAreaView className="flex-1 bg-[#F7F7F7]" edges={["top"]}>
      <View className="p-6 gap-5">
        <Text className="text-3xl font-bold text-gray-900">Tài khoản</Text>
        <Text className="text-base text-gray-900">{session.user?.name}</Text>
        <Text className="text-sm text-gray-600">{session.user?.email}</Text>
        <Text className="text-base text-gray-900">
          {restaurant?.name ?? "Đang tải thông tin quán…"}
        </Text>
        {restaurantConfig.isMock && (
          <Text className="text-sm text-amber-700">
            Đang sử dụng dữ liệu mô phỏng.
          </Text>
        )}
        {(isError || account.isError) && (
          <Pressable
            onPress={() => {
              void refetch();
              void account.refetch();
            }}
          >
            <Text className="text-red-700">
              Không thể tải thông tin. Nhấn để thử lại.
            </Text>
          </Pressable>
        )}
        {!confirmOpen && (
          <Pressable
            disabled={pending}
            onPress={() => setConfirmOpen(true)}
            className="bg-black rounded-full items-center p-4"
          >
            {pending ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-bold">Đăng xuất</Text>
            )}
          </Pressable>
        )}
        {confirmOpen && (
          <View className="bg-white rounded-3xl p-6 gap-5">
            <Text style={{ fontSize: 24, fontWeight: "700", color: "#111827" }}>
              Đăng xuất?
            </Text>
            <Text style={{ fontSize: 16, color: "#4B5563" }}>
              Vuốt để kết thúc phiên đăng nhập trên ứng dụng này.
            </Text>
            <SwipeToConfirm
              onComplete={() => {
                void logout();
              }}
              isLoading={pending}
              disabled={pending}
              type="warning"
              text="Vuốt để đăng xuất"
            />
            <Pressable
              disabled={pending}
              onPress={() => setConfirmOpen(false)}
              style={{ padding: 12, alignItems: "center" }}
            >
              <Text style={{ color: "#111827", fontWeight: "600" }}>Hủy</Text>
            </Pressable>
          </View>
        )}
      </View>
      <RestaurantBottomNav />
    </SafeAreaView>
  );
}
