import React, { useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Button, ImageWithFallback, SwipeToConfirm, toast } from "@repo/ui";
import { RestaurantBottomNav } from "../navigation";
import { Failure, panel } from "../menu/MenuParts";
import { parseSchedule } from "./schedule";
import { useRestaurantStore } from "./useRestaurantStore";
export function StoreScreen() {
  const store = useRestaurantStore(),
    router = useRouter(),
    data = store.restaurant;
  const [confirmation, setConfirmation] = useState<boolean>();
  const [error, setError] = useState<unknown>();
  const schedule = parseSchedule(data?.schedule);
  async function toggle() {
    if (confirmation === undefined || store.pending) return;
    try {
      await store.setOpen(confirmation);
      if (store.current()) {
        setConfirmation(undefined);
        toast.success("Đã cập nhật trạng thái quán.");
      }
    } catch (cause) {
      if (store.current()) {
        setError(cause);
        setConfirmation(undefined);
      }
    }
  }
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#f3f4f6" }}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 150, gap: 16 }}
      >
        <Text style={{ fontSize: 26, fontWeight: "800" }}>Thông tin quán</Text>
        {store.isLoading && (
          <ActivityIndicator accessibilityLabel="Đang tải thông tin quán" />
        )}
        {store.error && (
          <Failure error={store.error} retry={() => void store.refetch()} />
        )}
        {Boolean(error) && <Failure error={error} />}
        {data && (
          <>
            <View style={panel}>
              <Text style={{ fontSize: 22, fontWeight: "700" }}>
                {data.name}
              </Text>
              <Text>{data.description || "Chưa có mô tả"}</Text>
              <Text>Trạng thái: {data.status}</Text>
              <Button
                variant="secondary"
                disabled={
                  store.pending ||
                  Boolean(store.error) ||
                  !["OPEN", "CLOSED"].includes(data.status)
                }
                onPress={() => {
                  setError(undefined);
                  setConfirmation(data.status !== "OPEN");
                }}
              >
                {data.status === "OPEN" ? "Đóng quán" : "Mở quán"}
              </Button>
              <Button
                disabled={store.pending}
                onPress={() => router.push("/store-edit")}
              >
                Chỉnh sửa thông tin
              </Button>
            </View>
            {confirmation !== undefined && (
              <View style={panel}>
                <Text style={{ fontWeight: "700", fontSize: 20 }}>
                  {confirmation ? "Mở quán nhận đơn?" : "Tạm đóng quán?"}
                </Text>
                <Text>
                  Lịch hiển thị không tự thay đổi trạng thái nhận đơn của quán.
                </Text>
                <SwipeToConfirm
                  key={String(confirmation)}
                  text="Vuốt để xác nhận"
                  disabled={store.pending}
                  isLoading={store.pending}
                  onComplete={() => void toggle()}
                />
                <Button
                  variant="secondary"
                  disabled={store.pending}
                  onPress={() => setConfirmation(undefined)}
                >
                  Hủy
                </Button>
              </View>
            )}
            <View style={panel}>
              <Text style={{ fontSize: 20, fontWeight: "700" }}>
                Địa chỉ & liên hệ
              </Text>
              <Text>{data.address || "Chưa có địa chỉ"}</Text>
              <Text>
                Số điện thoại: {data.contactPhone || "Chưa có thông tin"}
              </Text>
              <Text>
                Tọa độ:{" "}
                {data.latitude === undefined ||
                data.latitude === null ||
                data.longitude === undefined ||
                data.longitude === null
                  ? "Chưa đủ thông tin vị trí"
                  : `${data.latitude}, ${data.longitude}`}
              </Text>
            </View>
            <View style={panel}>
              <Text style={{ fontSize: 20, fontWeight: "700" }}>
                Hình ảnh quán
              </Text>
              <View style={{ flexDirection: "row", gap: 12 }}>
                {[
                  { label: "Ảnh đại diện", url: data.avatarUrl },
                  { label: "Ảnh bìa", url: data.coverImageUrl },
                ].map((image) => (
                  <View key={image.label} style={{ flex: 1, gap: 8 }}>
                    <View
                      style={{
                        height: 120,
                        borderRadius: 12,
                        overflow: "hidden",
                      }}
                    >
                      <ImageWithFallback
                        source={image.url || null}
                        placeholderMode="food"
                        containerClassName="w-full h-full"
                        style={{ width: "100%", height: 120 }}
                      />
                    </View>
                    <Text>
                      {image.label}:{" "}
                      {image.url ? "Đã có URL ảnh" : "Chưa có ảnh"}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
            <View style={panel}>
              <Text style={{ fontSize: 20, fontWeight: "700" }}>
                Lịch hoạt động
              </Text>
              <Text>
                Lịch dành cho khách xem; mở/đóng nhận đơn được điều khiển riêng.
              </Text>
              {schedule.kind === "missing" && (
                <Text>Chưa có lịch hoạt động.</Text>
              )}
              {schedule.kind === "invalid" && (
                <>
                  <Text style={{ color: "#b91c1c" }}>
                    Lịch đã lưu chưa đọc được. Chưa áp dụng giờ mặc định.
                  </Text>
                  <Text selectable>{schedule.raw}</Text>
                </>
              )}
              {schedule.kind === "valid" &&
                (schedule.days.length ? (
                  schedule.days.map((day) => (
                    <View key={day.day}>
                      <Text style={{ fontWeight: "700" }}>
                        {day.day}: {day.isOpen ? "Mở cửa" : "Nghỉ"}
                      </Text>
                      <Text>
                        {day.shifts.length
                          ? day.shifts
                              .map((shift) => `${shift.open}–${shift.close}`)
                              .join(" · ")
                          : "Không có ca"}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text>Chưa thiết lập ngày hoạt động.</Text>
                ))}
            </View>
            <Button
              variant="secondary"
              disabled={store.pending}
              onPress={() => void store.refetch()}
            >
              Tải lại thông tin quán
            </Button>
          </>
        )}
      </ScrollView>
      <RestaurantBottomNav />
    </SafeAreaView>
  );
}
