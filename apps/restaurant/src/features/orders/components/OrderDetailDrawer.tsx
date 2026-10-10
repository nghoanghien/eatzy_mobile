import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Linking,
  ScrollView,
} from "react-native";
import {
  Sheet,
  SheetFooter,
  cn,
  haptic,
  MapPin,
  Bike,
  Package,
  Ticket,
  CheckCircle2,
  XCircle,
  X,
  ChevronRight,
  Phone,
  useSwipeConfirmation,
} from "@repo/ui";
import { RestaurantOrder, OrderItem } from "../types/order.types";

export interface OrderDetailDrawerProps {
  order: RestaurantOrder | null;
  onClose: () => void;
  onAccept?: (orderId: string) => void;
  onReject?: (orderId: string, reason: string) => void;
  onFinish?: (orderId: string) => void;
  formatVnd: (val: number) => string;
  loading?: boolean;
}

const REJECTION_REASONS = [
  "Out of stock",
  "Restaurant overloaded",
  "Cannot contact customer",
  "Delivery address too far",
  "Item unavailable",
  "Other reasons",
];

export const OrderDetailDrawer: React.FC<OrderDetailDrawerProps> = ({
  order,
  onClose,
  onAccept,
  onReject,
  onFinish,
  formatVnd,
  loading = false,
}) => {
  const { confirm } = useSwipeConfirmation();
  const [showRejectReasons, setShowRejectReasons] = useState(false);

  if (!order) return null;

  const commission = order.subtotal * (order.commissionRate / 100);
  const netProfit = order.subtotal - commission;
  const isPending = order.status === "pending";
  const isInProgress = order.status === "in_progress";
  const isWaitingDriver = order.status === "waiting_driver";

  const handleCall = (phoneNumber?: string) => {
    if (!phoneNumber) return;
    haptic.selection();
    Linking.openURL(`tel:${phoneNumber}`);
  };

  const handleConfirmOrder = () => {
    haptic.medium();
    onAccept?.(order.id);
    onClose();
  };

  const handleSelectReason = (reason: string) => {
    confirm({
      title: "Reject order",
      description: `Are you sure you want to reject this order for: "${reason}"?`,
      confirmText: "Reject",
      type: "danger",
      onConfirm: () => {
        onReject?.(order.id, reason);
        setShowRejectReasons(false);
        onClose();
      },
    });
  };

  const handleFinishOrder = () => {
    haptic.medium();
    onFinish?.(order.id);
    onClose();
  };

  return (
    <Sheet
      visible={Boolean(order)}
      onClose={() => {
        setShowRejectReasons(false);
        onClose();
      }}
      snapPoints={["88%", "96%"]}
      backgroundStyle={{
        backgroundColor: "#F8F9FA",
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
      }}
      handleStyle={{
        backgroundColor: "#F8F9FA",
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
        paddingTop: 8,
        paddingBottom: 2,
      }}
      handleIndicatorStyle={{
        backgroundColor: "#E2E8F0",
        width: 44,
        height: 5,
        borderRadius: 9999,
      }}
      footer={
        <SheetFooter
          className="bg-white border-t border-gray-100 rounded-t-[32px] p-3 shadow-lg"
          includeSafeBottom
        >
          {!showRejectReasons ? (
            <View className="flex-col gap-2.5 w-full">
              {isPending && (
                <>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleConfirmOrder}
                    disabled={loading}
                    style={{
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.2,
                      shadowRadius: 8,
                      elevation: 4,
                    }}
                    className="w-full py-3.5 rounded-3xl bg-[#1A1A1A] flex-row items-center justify-center gap-3"
                  >
                    <Text className="text-white font-bold text-base">
                      Confirm Order
                    </Text>
                    <View className="w-7 h-7 rounded-full bg-primary items-center justify-center">
                      <CheckCircle2 size={16} color="#000000" strokeWidth={3} />
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setShowRejectReasons(true)}
                    disabled={loading}
                    className="w-full py-3.5 rounded-3xl bg-white border-2 border-gray-200 flex-row items-center justify-center gap-2"
                  >
                    <XCircle size={18} color="#6B7280" />
                    <Text className="text-gray-600 font-bold text-base">
                      Reject Order
                    </Text>
                  </TouchableOpacity>
                </>
              )}

              {isInProgress && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleFinishOrder}
                  disabled={loading}
                  style={{
                    shadowColor: "#84CC16",
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                    elevation: 5,
                  }}
                  className="w-full py-3.5 rounded-3xl bg-lime-500 flex-row items-center justify-center gap-3"
                >
                  <Text className="text-white font-bold text-base">
                    Mark as Ready
                  </Text>
                  <CheckCircle2 size={18} color="#FFFFFF" strokeWidth={2.5} />
                </TouchableOpacity>
              )}

              {isWaitingDriver && (
                <View className="w-full py-3.5 rounded-3xl bg-blue-50 border border-blue-200 flex-row items-center justify-center gap-2">
                  <Bike size={18} color="#3B82F6" strokeWidth={2.5} />
                  <Text className="text-blue-600 font-bold text-sm">
                    Awaiting Driver Pickup
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <View className="bg-white rounded-3xl border border-gray-100 w-full p-2">
              <View className="flex-row items-center justify-between p-2 border-b border-gray-50">
                <Text className="font-bold text-gray-800 text-sm">
                  Select Reason
                </Text>
                <TouchableOpacity
                  onPress={() => setShowRejectReasons(false)}
                  className="p-1 rounded-full bg-gray-100"
                >
                  <X size={16} color="#4B5563" />
                </TouchableOpacity>
              </View>
              <View className="py-1">
                {REJECTION_REASONS.map((reason) => (
                  <TouchableOpacity
                    key={reason}
                    onPress={() => handleSelectReason(reason)}
                    className="w-full px-3 py-2.5 rounded-xl flex-row items-center justify-between active:bg-red-50"
                  >
                    <Text className="text-xs font-medium text-gray-700">
                      {reason}
                    </Text>
                    <ChevronRight size={14} color="#9CA3AF" />
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </SheetFooter>
      }
    >
      {/* Header matching MobileOrderDrawer.tsx */}
      <View className="flex-row items-center justify-between px-5 py-4 border-b border-gray-100 bg-[#F8F9FA]">
        <View>
          <Text className="text-2xl font-bold font-anton text-[#1A1A1A]">
            ORDER DETAILS
          </Text>
          <View className="flex-row items-center gap-2 mt-0.5">
            <Text className="text-gray-500 text-xs font-semibold">
              Order ID: #{order.code}
            </Text>
            <Text className="text-gray-300 text-xs">•</Text>
            <Text className="text-gray-500 text-xs font-semibold">
              {order.timeOnly || order.createdAt}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onClose}
          className="p-2 bg-gray-100 rounded-full"
        >
          <X size={18} color="#374151" />
        </TouchableOpacity>
      </View>

      {/* Scrollable Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: 24,
          gap: 16,
        }}
      >
        {/* 1. Stats Row matching web MobileOrderDrawer */}
        <View
          style={{
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 16,
            elevation: 4,
          }}
          className="flex-row items-center justify-between bg-gray-900 p-5 rounded-[28px]"
        >
          <View className="items-center flex-1 border-r border-white/10 px-1">
            <Text className="text-[9px] text-white/40 font-semibold uppercase tracking-[0.2em] mb-1">
              Earning
            </Text>
            <Text className="text-lg font-bold text-primary font-anton leading-none">
              {formatVnd(netProfit)}
            </Text>
          </View>

          <View className="items-center flex-1 border-r border-white/10 px-1">
            <Text className="text-[9px] text-white/40 font-semibold uppercase tracking-[0.2em] mb-1">
              Quantity
            </Text>
            <Text className="text-lg font-bold text-white font-anton leading-none">
              {order.items.length} món
            </Text>
          </View>

          <View className="items-center flex-1 px-1">
            <Text className="text-[9px] text-white/40 font-semibold uppercase tracking-[0.2em] mb-1">
              Status
            </Text>
            <Text className="text-sm font-bold text-white font-anton leading-none uppercase tracking-wide">
              {order.status === "pending"
                ? "PENDING"
                : order.status === "in_progress"
                  ? "IN PROGRESS"
                  : "WAITING"}
            </Text>
          </View>
        </View>

        {/* 2. Delivery Route / Customer Info Card */}
        <View className="rounded-[32px] p-5 border-2 border-gray-200 bg-white">
          <View className="flex-row items-center gap-3 mb-4">
            <View className="w-10 h-10 rounded-2xl bg-gray-100 items-center justify-center">
              <MapPin size={20} color="#9CA3AF" />
            </View>
            <Text className="text-xl font-black font-anton text-[#1A1A1A]">
              DELIVERY ROUTE
            </Text>
          </View>

          <View className="flex-row gap-4 mt-2">
            {/* Visual Route Indicator */}
            <View className="items-center py-1">
              <View className="w-8 h-8 rounded-full bg-lime-100 items-center justify-center shadow-sm">
                <View className="w-2.5 h-2.5 rounded-full bg-primary" />
              </View>
              <View className="w-0.5 flex-1 bg-gray-200 my-1" />
              <View className="w-8 h-8 rounded-full bg-red-100 items-center justify-center shadow-sm">
                <MapPin size={16} color="#EF4444" />
              </View>
            </View>

            {/* Route Info */}
            <View className="flex-1 justify-between py-0.5">
              {/* Customer */}
              <View className="flex-row items-start justify-between">
                <View className="flex-1 mr-2">
                  <Text className="text-xs font-bold text-primary uppercase tracking-wide mb-1">
                    Customer
                  </Text>
                  <Text className="font-bold text-[#1A1A1A] text-sm mb-0.5" numberOfLines={1}>
                    {order.customer?.name || "Guest User"}
                  </Text>
                  {order.customer?.phoneNumber ? (
                    <Text className="text-xs text-gray-500 font-medium">
                      {order.customer.phoneNumber}
                    </Text>
                  ) : null}
                </View>

                {order.customer?.phoneNumber ? (
                  <TouchableOpacity
                    onPress={() => handleCall(order.customer.phoneNumber)}
                    className="w-8 h-8 rounded-full bg-lime-100 items-center justify-center"
                  >
                    <Phone size={14} color="#84CC16" />
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Delivery Destination */}
              <View className="mt-4">
                <Text className="text-xs font-bold text-red-500 uppercase tracking-wide mb-1">
                  Điểm giao
                </Text>
                <Text className="font-bold text-[#1A1A1A] text-sm leading-snug">
                  {order.deliveryLocation?.address || "Address not provided"}
                </Text>
              </View>
            </View>
          </View>

          {/* Customer notes if any */}
          {order.customerNotes ? (
            <View className="mt-4 pt-3 border-t border-gray-100 bg-gray-50 p-3 rounded-2xl">
              <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-0.5">
                Ghi chú của khách:
              </Text>
              <Text className="text-xs text-gray-700 italic">
                "{order.customerNotes}"
              </Text>
            </View>
          ) : null}
        </View>

        {/* 3. Driver Assigned Card (if assigned) */}
        {order.driver?.name ? (
          <View className="flex-row items-center gap-4 p-4 bg-blue-50 rounded-[28px] border-2 border-blue-100 shadow-sm">
            <View className="w-12 h-12 rounded-2xl bg-blue-500 items-center justify-center shrink-0 border border-blue-200">
              <Bike size={24} color="#FFFFFF" strokeWidth={2.5} />
            </View>
            <View className="flex-1">
              <Text className="text-[10px] font-bold text-blue-500 uppercase tracking-wider mb-0.5">
                Driver Assigned
              </Text>
              <Text className="font-bold text-[#1A1A1A] text-sm">
                {order.driver.name}
              </Text>
              <Text className="text-[10px] text-blue-400 font-semibold mt-0.5 uppercase tracking-wider">
                {order.driver.vehiclePlate ? `Biển số: ${order.driver.vehiclePlate}` : "Active & Heading"}
              </Text>
            </View>

            {order.driver.phoneNumber ? (
              <TouchableOpacity
                onPress={() => handleCall(order.driver?.phoneNumber)}
                className="w-9 h-9 rounded-full bg-blue-100 items-center justify-center"
              >
                <Phone size={15} color="#3B82F6" />
              </TouchableOpacity>
            ) : null}
          </View>
        ) : null}

        {/* 4. Order Inventory */}
        <View className="rounded-[32px] p-5 shadow-sm border-2 border-gray-200 bg-white">
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-2xl bg-gray-100 items-center justify-center">
                <Package size={20} color="#9CA3AF" />
              </View>
              <Text className="text-xl font-black font-anton text-[#1A1A1A]">
                ORDER INVENTORY
              </Text>
            </View>
            <View className="bg-[#1A1A1A] px-3 py-1 rounded-lg">
              <Text className="text-xs font-bold text-white">
                {order.items.length} món
              </Text>
            </View>
          </View>

          <View className="gap-2">
            {order.items.map((item: OrderItem) => (
              <View
                key={item.id}
                className="flex-row items-center justify-between py-2.5 border-b border-gray-50"
              >
                <View className="flex-row items-center gap-3 flex-1 min-w-0 mr-2">
                  <View className="w-10 h-10 rounded-[14px] bg-gray-100 items-center justify-center flex-shrink-0">
                    <Text className="text-[#1A1A1A] font-anton font-bold text-lg">
                      {item.quantity}x
                    </Text>
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text className="font-bold text-[#1A1A1A] text-sm" numberOfLines={1}>
                      {item.name}
                    </Text>
                    {(item.options?.variant || (item.options?.addons && item.options.addons.length > 0)) && (
                      <Text className="mt-0.5 text-[10px] text-gray-400 font-medium italic" numberOfLines={1}>
                        {item.options?.variant ? `${item.options.variant.name} ` : ""}
                        {item.options?.addons && item.options.addons.length > 0
                          ? `(+${item.options.addons.map((a) => a.name).join(", ")})`
                          : ""}
                      </Text>
                    )}
                  </View>
                </View>
                <Text className="font-bold text-[#1A1A1A] text-sm whitespace-nowrap">
                  {formatVnd(item.price * item.quantity)}
                </Text>
              </View>
            ))}
          </View>

          <View className="h-px bg-gray-100 my-4" />

          <View className="gap-2.5 px-1">
            <View className="flex-row justify-between items-center">
              <Text className="text-gray-500 font-medium text-sm">Tạm tính</Text>
              <Text className="font-bold text-gray-900 text-sm">
                {formatVnd(order.subtotal)}
              </Text>
            </View>
            <View className="flex-row justify-between items-center">
              <Text className="text-gray-500 font-medium text-sm">Phí giao hàng</Text>
              <Text className="font-bold text-gray-900 text-sm">
                {formatVnd(order.fee)}
              </Text>
            </View>

            {order.discount > 0 && (
              <View className="flex-row justify-between items-center">
                <View className="flex-row items-center gap-1.5">
                  <Ticket size={14} color="#EF4444" />
                  <Text className="text-red-500 font-bold text-sm">Khuyến mãi</Text>
                </View>
                <Text className="text-red-500 font-bold text-sm">
                  -{formatVnd(order.discount)}
                </Text>
              </View>
            )}
          </View>

          <View className="h-px bg-gray-100 my-4" />

          <View className="flex-row justify-between items-center pt-1 px-1">
            <Text className="font-bold text-[#1A1A1A] text-base">Tổng thanh toán</Text>
            <Text className="font-anton text-[26px] text-primary leading-none">
              {formatVnd(order.total)}
            </Text>
          </View>
        </View>

        {/* 5. Payment Audit */}
        <View className="bg-[#1A1A1A] rounded-[32px] p-5 shadow-2xl text-white relative overflow-hidden">
          <Text className="text-xs font-black font-anton text-white/30 mb-5 uppercase tracking-[0.3em]">
            PAYMENT AUDIT
          </Text>
          <View className="gap-3.5">
            <View className="flex-row justify-between items-center">
              <Text className="text-xs font-bold uppercase tracking-widest text-white/50">
                Gross Subtotal
              </Text>
              <Text className="text-sm font-bold text-white/80">
                {formatVnd(order.subtotal)}
              </Text>
            </View>

            <View className="flex-row justify-between items-center">
              <Text className="text-xs font-bold uppercase tracking-widest text-red-400">
                Commission Fee ({order.commissionRate}%)
              </Text>
              <Text className="text-sm font-bold text-red-400">
                -{formatVnd(commission)}
              </Text>
            </View>

            <View className="h-px bg-white/10 my-3" />

            <View className="flex-row justify-between items-end">
              <View>
                <Text className="text-[9px] font-black text-primary uppercase tracking-[0.2em] mb-1">
                  Your Net Profit
                </Text>
                <Text className="text-3xl font-bold font-anton text-white leading-none">
                  {formatVnd(netProfit)}
                </Text>
              </View>

              <View className="bg-primary px-3 py-1.5 rounded-xl">
                <Text className="text-black text-[10px] font-bold uppercase tracking-widest">
                  {order.status === "pending" ? "PENDING" : order.status}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View className="items-center pt-2 opacity-30 pb-4">
          <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.4em]">
            End of report
          </Text>
        </View>
      </ScrollView>
    </Sheet>
  );
};

export default OrderDetailDrawer;
