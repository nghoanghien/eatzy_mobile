import { ScrollView as GestureScrollView } from "react-native-gesture-handler";
import React from "react";
import {
  View,
  Text,
  Pressable,
  Linking,
  useWindowDimensions,
} from "react-native";
import { Sheet, SheetFooter, Button } from "@repo/ui";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { vietnamDateTime } from "../../history/history";
import type { RestaurantOrder } from "../types/order.types";
import { driverLabels } from "../utils/order.mappers";

export interface OrderDetailDrawerProps {
  order: RestaurantOrder | null;
  onClose: () => void;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  onFinish: (id: string) => void;
  formatVnd: (value: number) => string;
  loading?: boolean;
  stale?: boolean;
  readOnly?: boolean;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-4 py-2">
      <Text className="text-gray-500 flex-1">{label}</Text>
      <Text className="text-gray-900 font-bold flex-1 text-right">{value}</Text>
    </View>
  );
}

export function OrderDetailDrawer({
  order,
  onClose,
  onAccept,
  onReject,
  onFinish,
  formatVnd,
  loading = false,
  stale = false,
  readOnly = false,
}: OrderDetailDrawerProps) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sheetHeight = Math.max(1, (height - insets.top - insets.bottom) * 0.88);
  if (!order) return null;
  const workflowBlocked = Boolean(
    order.workflowStatus && order.workflowStatus !== "ACTIVE",
  );
  const money = (value: number | null) =>
    value === null ? "Chờ đối soát" : formatVnd(value);
  const call = (phone?: string) => {
    if (phone) void Linking.openURL(`tel:${phone}`).catch(() => {});
  };
  return (
    <Sheet
      visible
      onClose={onClose}
      snapPoints={readOnly ? [sheetHeight] : ["88%", "96%"]}
      backgroundStyle={{ backgroundColor: "#1A1D24" }}
    >
      <View
        style={{
          height: readOnly
            ? Math.max(0, sheetHeight - 32)
            : Math.max(260, height * 0.88 - 32),
        }}
      >
        <Text className="text-white font-bold text-xl px-5 py-3">{`#${order.code} - ${order.rawOrderStatus}`}</Text>
        <GestureScrollView
          nestedScrollEnabled
          disallowInterruption
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 20, paddingBottom: 240, gap: 16 }}
        >
          <View className="bg-white p-5 rounded-3xl">
            <Row label="Trạng thái" value={order.rawOrderStatus} />
            {readOnly && (
              <>
                <Row
                  label="Thanh toán"
                  value={order.paymentMethod ?? "Chưa có thông tin"}
                />
                <Row
                  label="Trạng thái thanh toán"
                  value={order.paymentStatus ?? "Chưa có thông tin"}
                />
              </>
            )}
            {order.status === "unsupported" && (
              <Text className="text-amber-700">
                Trạng thái chưa hỗ trợ. Không thể cập nhật đơn này.
              </Text>
            )}
            {order.workflowStatus && (
              <Row label="Workflow" value={order.workflowStatus} />
            )}
            {order.cancellationReason && (
              <Row label="Lý do hủy/từ chối" value={order.cancellationReason} />
            )}
            <Row
              label="Đặt lúc"
              value={
                readOnly
                  ? vietnamDateTime(order.createdAt)
                  : new Date(order.createdAt).toLocaleString("vi-VN")
              }
            />
            <Row label="Khách hàng" value={order.customer.name} />
            {order.customer.phoneNumber && (
              <Pressable onPress={() => call(order.customer.phoneNumber)}>
                <Text className="text-blue-700 py-2">
                  Gọi {order.customer.phoneNumber}
                </Text>
              </Pressable>
            )}
            <Row
              label="Địa chỉ giao"
              value={order.deliveryLocation.address || "Chưa có thông tin"}
            />
            {order.deliveryLocation.distance !== undefined && (
              <Row
                label="Khoảng cách"
                value={order.deliveryLocation.distance}
              />
            )}
          </View>
          <View className="bg-white p-5 rounded-3xl">
            <Text className="font-bold text-lg text-gray-900">Tài xế</Text>
            <Text className="text-blue-700 py-2">
              {!order.driver &&
              ["picked", "completed", "cancelled"].includes(order.status)
                ? "Không có thông tin tài xế"
                : driverLabels[order.driverAcceptance]}
            </Text>
            {order.driver && (
              <>
                <Row label="Họ tên" value={order.driver.name} />
                {order.driver.vehiclePlate && (
                  <Row label="Biển số" value={order.driver.vehiclePlate} />
                )}
                {order.driver.phoneNumber && (
                  <Pressable onPress={() => call(order.driver?.phoneNumber)}>
                    <Text className="text-blue-700 py-2">
                      Gọi {order.driver.phoneNumber}
                    </Text>
                  </Pressable>
                )}
              </>
            )}
            {order.driverAcceptance === "pending" &&
              order.driverOfferExpiresAt && (
                <Row
                  label="Hạn xác nhận"
                  value={
                    readOnly
                      ? vietnamDateTime(order.driverOfferExpiresAt)
                      : new Date(order.driverOfferExpiresAt).toLocaleTimeString(
                          "vi-VN",
                        )
                  }
                />
              )}
          </View>
          <View className="bg-white p-5 rounded-3xl gap-3">
            <Text className="font-bold text-lg text-gray-900">
              Món ăn (
              {order.items.reduce((sum, item) => sum + item.quantity, 0)})
            </Text>
            {order.items.map((item) => (
              <View key={item.id} className="border-b border-gray-100 pb-3">
                <Row
                  label={`${item.quantity} × ${item.name}`}
                  value={formatVnd(item.price)}
                />
                {item.options?.addons?.map((option, index) => (
                  <Row
                    key={index}
                    label={option.name}
                    value={formatVnd(option.price)}
                  />
                ))}
                {item.notes && (
                  <Text className="text-gray-600">{item.notes}</Text>
                )}
              </View>
            ))}
            {order.customerNotes ? (
              <Text className="text-amber-800">
                Ghi chú: {order.customerNotes}
              </Text>
            ) : (
              <Text className="text-gray-500">Không có ghi chú</Text>
            )}
          </View>
          <View className="bg-white p-5 rounded-3xl">
            <Row label="Tiền món" value={formatVnd(order.subtotal)} />
            <Row label="Phí giao hàng" value={formatVnd(order.fee)} />
            <Row label="Giảm giá" value={formatVnd(order.discount)} />
            <Row label="Tổng thanh toán" value={formatVnd(order.total)} />
            <Row
              label="Phí hoa hồng"
              value={money(order.restaurantCommissionAmount)}
            />
            <Row
              label="Quán thực nhận"
              value={money(order.restaurantNetEarning)}
            />
          </View>
        </GestureScrollView>
        <SheetFooter className="bg-white p-4 gap-3">
          {workflowBlocked && (
            <Text className="text-amber-700">
              Quy trình đơn chưa sẵn sàng cập nhật. Vui lòng kiểm tra lại.
            </Text>
          )}
          {stale && (
            <Text className="text-red-700">
              Chưa tải lại được đơn. Đóng và thử lại trước khi cập nhật.
            </Text>
          )}
          {!readOnly && order.rawOrderStatus === "PENDING" && (
            <View className="gap-2">
              <Button
                disabled={loading || stale || workflowBlocked}
                onPress={() => onAccept(order.id)}
              >
                Nhận đơn
              </Button>
              <Button
                disabled={loading || stale || workflowBlocked}
                variant="secondary"
                onPress={() => onReject(order.id)}
              >
                Từ chối đơn
              </Button>
            </View>
          )}
          {!readOnly &&
            ["PREPARING", "DRIVER_ASSIGNED"].includes(order.rawOrderStatus) && (
              <Button
                disabled={loading || stale || workflowBlocked}
                onPress={() => onFinish(order.id)}
              >
                Đã xong món
              </Button>
            )}
          <Button variant="secondary" onPress={onClose}>
            Đóng
          </Button>
        </SheetFooter>
      </View>
    </Sheet>
  );
}
export default OrderDetailDrawer;
