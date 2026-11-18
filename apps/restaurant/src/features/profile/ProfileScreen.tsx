import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import { Button, SwipeToConfirm, toast, haptic } from "@repo/ui";
import { AlertSound } from "@repo/lib";
import { useSoundSetting, useHapticsSetting } from "@repo/hooks";
import { useAppSettingsStore } from "@repo/store";
import { restaurantSession } from "../../services/restaurant-api";
import { cancelled } from "../../services/restaurant-api/errors";
import { useRestaurantSession } from "../auth/hooks/useRestaurantSession";
import { useRestaurantIdentity } from "../auth/hooks/useRestaurantIdentity";
import { RestaurantBottomNav } from "../navigation";
import { Failure, panel } from "../menu/MenuParts";
import { logoutAtEpoch } from "./logout";
export function ProfileScreen() {
  const session = useRestaurantSession(),
    identity = useRestaurantIdentity();
  const current = () => restaurantSession.getSnapshot().epoch === session.epoch;
  const account = useQuery({
    queryKey: ["auth-restaurant", session.epoch, session.user?.id, "account"],
    enabled: session.status === "authenticated",
    retry: false,
    meta: { persist: false, skipGlobalError: true },
    queryFn: async ({ signal }) => {
      if (!current()) throw cancelled();
      const data = await restaurantSession.account(signal);
      if (!current()) throw cancelled();
      return data;
    },
  });
  const user = account.data?.user ?? session.user;
  const sound = useSoundSetting(),
    haptics = useHapticsSetting();
  const keepAwake = useAppSettingsStore((state) => state.keepAwakeWhenOnline),
    setKeepAwake = useAppSettingsStore((state) => state.setKeepAwakeWhenOnline);
  const [confirm, setConfirm] = useState(false),
    [pending, setPending] = useState(false);
  const busy = useRef(false),
    mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  async function logout() {
    if (busy.current || !current()) return;
    busy.current = true;
    setPending(true);
    const request = logoutAtEpoch(restaurantSession, session.epoch);
    const endingEpoch = restaurantSession.getSnapshot().epoch;
    try {
      await request;
    } catch (error) {
      if (
        restaurantSession.getSnapshot().epoch === endingEpoch &&
        !(error instanceof Error && error.name === "CanceledError")
      )
        toast.error(
          "Phiên trên máy đã kết thúc, nhưng chưa xác nhận được đăng xuất trên server.",
        );
    } finally {
      busy.current = false;
      if (mounted.current && current()) setPending(false);
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 150, gap: 16 }}
      >
        <Text style={{ fontSize: 26, fontWeight: "800" }}>
          Tài khoản & thiết lập
        </Text>
        {account.isLoading && (
          <ActivityIndicator accessibilityLabel="Đang tải hồ sơ" />
        )}
        {account.error && (
          <Failure error={account.error} retry={() => void account.refetch()} />
        )}
        <View style={panel}>
          <Text style={{ fontSize: 20, fontWeight: "700" }}>
            Thông tin tài khoản
          </Text>
          <Text>{user?.name}</Text>
          <Text>{user?.email}</Text>
          <Text>Số điện thoại: {user?.phone || "Chưa có thông tin"}</Text>
          <Text>Vai trò: {user?.role.name}</Text>
          <Text>
            Quán:{" "}
            {identity.restaurant?.name ||
              (identity.isLoading ? "Đang tải…" : "Chưa tải được")}
          </Text>
          <Text>Màn hình hiện hỗ trợ xem thông tin tài khoản.</Text>
        </View>
        {identity.error && (
          <Failure
            error={identity.error}
            retry={() => void identity.refetch()}
          />
        )}
        <View style={panel}>
          <Text style={{ fontSize: 20, fontWeight: "700" }}>
            Thiết lập trên thiết bị
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text style={{ flex: 1 }}>Âm báo đơn mới</Text>
            <Switch
              accessibilityLabel="Âm báo đơn mới"
              value={sound.soundEnabled}
              onValueChange={sound.setSoundEnabled}
            />
          </View>
          <Text>Âm lượng: {Math.round(sound.soundVolume * 100)}%</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {[0, 0.25, 0.5, 0.75, 1].map((volume) => (
              <Button
                key={volume}
                variant={sound.soundVolume === volume ? "primary" : "secondary"}
                accessibilityState={{ selected: sound.soundVolume === volume }}
                onPress={() => sound.setSoundVolume(volume)}
              >
                {`${Math.round(volume * 100)}%`}
              </Button>
            ))}
          </View>
          <Button
            variant="secondary"
            disabled={!sound.soundEnabled || sound.soundVolume === 0}
            onPress={() => AlertSound.play("newOrder")}
          >
            Thử âm báo
          </Button>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text style={{ flex: 1 }}>Phản hồi rung</Text>
            <Switch
              accessibilityLabel="Phản hồi rung"
              value={haptics.hapticsEnabled}
              onValueChange={haptics.setHapticsEnabled}
            />
          </View>
          <Button
            variant="secondary"
            disabled={!haptics.hapticsEnabled}
            onPress={() => haptic.selection()}
          >
            Thử phản hồi rung
          </Button>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
            }}
          >
            <Text style={{ flex: 1 }}>Giữ màn hình sáng khi quán đang mở</Text>
            <Switch
              accessibilityLabel="Giữ màn hình sáng khi quán mở"
              value={keepAwake}
              onValueChange={setKeepAwake}
            />
          </View>
        </View>
        <Button
          variant="secondary"
          disabled={pending}
          onPress={() => {
            void account.refetch();
            void identity.refetch();
          }}
        >
          Tải lại hồ sơ
        </Button>
        {!confirm ? (
          <Button disabled={pending} onPress={() => setConfirm(true)}>
            Đăng xuất
          </Button>
        ) : (
          <View style={panel}>
            <Text style={{ fontSize: 22, fontWeight: "700" }}>Đăng xuất?</Text>
            <Text>
              Phiên đăng nhập và dữ liệu riêng của tài khoản sẽ được xóa khỏi
              ứng dụng.
            </Text>
            <SwipeToConfirm
              text="Vuốt để đăng xuất"
              disabled={pending}
              isLoading={pending}
              onComplete={() => void logout()}
            />
            <Button
              variant="secondary"
              disabled={pending}
              onPress={() => setConfirm(false)}
            >
              Hủy đăng xuất
            </Button>
          </View>
        )}
      </ScrollView>
      <RestaurantBottomNav />
    </SafeAreaView>
  );
}
