import React from "react";
import { Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { orderApi } from "@repo/api";
import { ShimmerBox } from "@repo/app-ui";
import type { OrderResponse, WalletTransactionResponse } from "@repo/types";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  Bike,
  CalendarDays,
  Hash,
  MapPin,
  Package,
  Phone,
  ReceiptText,
  ShoppingBag,
  Store,
  User,
  Wallet,
  type LucideIcon,
} from "@repo/ui";
import { Card, InfoRow, Note } from "@/components/Details";
import { Pill } from "@/components/Pill";
import { Sheet, type SheetState } from "@/components/Sheet";
import { dateTimeOf, referenceOf, signedVnd, vnd } from "@/shared/format";
import { orderStatus, transactionStatus } from "@/shared/labels";
import { isIncoming, ownerOf, signedAmountOf, typeOf } from "./transaction";

const PAYMENTS: Record<string, string> = {
  cod: "Tiền mặt (COD)",
  cash: "Tiền mặt",
  vnpay: "VNPay",
  wallet: "Ví Eatzy",
};

interface TransactionDetailsProps {
  sheet: SheetState & { isInUse: boolean };
  row: WalletTransactionResponse | null;
}

export function TransactionDetails({ sheet, row }: TransactionDetailsProps) {
  const orderId = row?.order?.id;
  const order = useQuery({
    queryKey: ["admin-order", orderId],
    queryFn: async () => (await orderApi.getOrderById(orderId!)).data ?? null,
    enabled: !!orderId && sheet.isInUse,
  });
  if (!row) return null;
  const isIn = isIncoming(row);
  const Icon = isIn ? ArrowDownLeft : ArrowUpRight;

  return (
    <Sheet sheet={sheet} title="Chi tiết giao dịch">
      <View className="items-center rounded-[32px] bg-[#1A1A1A] px-5 py-7">
        <View
          className={`h-14 w-14 items-center justify-center rounded-[20px] ${isIn ? "bg-lime-400" : "bg-white/15"}`}
        >
          <Icon size={26} color={isIn ? "#1A2E05" : "#FFFFFF"} strokeWidth={2.5} />
        </View>
        <Text className="mt-3 text-[11px] font-bold uppercase tracking-wider text-white/50">
          {typeOf(row.transactionType)}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          className={`font-anton text-[38px] font-bold leading-[52px] ${isIn ? "text-lime-400" : "text-white"}`}
        >
          {signedVnd(signedAmountOf(row))}
        </Text>
        <Text className="text-[13px] font-medium text-white/60">Số dư sau giao dịch {vnd(row.balanceAfter)}</Text>
      </View>

      <Card title="Thông tin giao dịch" icon={ReceiptText} aside={<Pill {...transactionStatus(row.status)} />}>
        <InfoRow icon={Hash} label="Mã giao dịch" value={referenceOf(row.id)} canCopy />
        <InfoRow icon={User} label="Chủ ví" value={ownerOf(row)} />
        <InfoRow icon={CalendarDays} label="Thời gian" value={dateTimeOf(row.createdAt)} />
        <InfoRow icon={ReceiptText} label="Nội dung" value={row.description || "Hệ thống tự ghi"} />
      </Card>

      {!orderId ? null : order.isPending ? (
        <Card title={`Đơn hàng #${orderId}`} icon={ShoppingBag}>
          <View className="gap-3">
            {[0, 1, 2].map((i) => (
              <View key={i} className="flex-row items-center gap-3 py-2">
                <View className="h-10 w-10 rounded-full bg-gray-100" />
                <View className="flex-1 gap-2">
                  <View className="h-2 w-16 rounded-full bg-gray-100" />
                  <ShimmerBox tone="gray100" className="h-4 w-40 rounded-md" />
                </View>
              </View>
            ))}
          </View>
        </Card>
      ) : order.data ? (
        <OrderCards order={order.data} />
      ) : (
        <Note icon={AlertCircle}>
          Giao dịch này gắn với đơn #{orderId} nhưng không tải được chi tiết. Đơn có thể đã được lưu trữ hoặc bị giới
          hạn quyền xem.
        </Note>
      )}
    </Sheet>
  );
}

function OrderCards({ order }: { order: OrderResponse }) {
  const commission = order.restaurantCommissionAmount ?? 0;
  const net = order.restaurantNetEarning ?? 0;
  const gross = net + commission;
  const discount = order.discountAmount ?? 0;
  const voucher = order.vouchers?.[0];
  return (
    <>
      <Card title={`Đơn hàng #${order.id}`} icon={ShoppingBag} aside={<Pill {...orderStatus(order.orderStatus)} />}>
        <InfoRow icon={User} label="Khách hàng" value={order.customer.name} />
        <InfoRow icon={Phone} label="Điện thoại khách" value={order.customer.phoneNumber} canCopy />
        {order.driver ? (
          <>
            <InfoRow
              icon={Bike}
              label="Tài xế"
              value={[order.driver.name, order.driver.vehicleLicensePlate].filter(Boolean).join(" · ")}
            />
            <InfoRow icon={Phone} label="Điện thoại tài xế" value={order.driver.phoneNumber} canCopy />
          </>
        ) : (
          <InfoRow icon={Bike} label="Tài xế" value="Chưa có tài xế" />
        )}
      </Card>
      <Card title="Lộ trình" icon={MapPin}>
        <Stop
          icon={Store}
          label="Lấy hàng"
          name={order.restaurant.name}
          place={order.restaurant.address}
          look="bg-lime-100"
          ink="#65A30D"
        />
        <View className="ml-5 h-6 border-l-2 border-dotted border-gray-200" />
        <Stop icon={MapPin} label="Giao đến" name={order.deliveryAddress} look="bg-red-50" ink="#EF4444" />
      </Card>
      <Card title="Món đã đặt" icon={Package} aside={<Count of={order.orderItems.length} />}>
        <View className="gap-3">
          {order.orderItems.map((item, i) => (
            <View key={i} className="flex-row items-start gap-3">
              <Text className="min-w-[28px] text-sm font-black text-lime-700">{item.quantity}×</Text>
              <Text className="flex-1 text-sm font-semibold text-gray-900">{item.dish.name}</Text>
              <Text className="text-sm font-bold text-gray-900">{vnd(item.priceAtPurchase * item.quantity)}</Text>
            </View>
          ))}
        </View>
        <View className="mt-4 gap-2 border-t border-gray-100 pt-4">
          <Line label="Tạm tính" value={vnd(order.subtotal)} />
          <Line label="Phí giao hàng" value={vnd(order.deliveryFee)} />
          {discount > 0 ? (
            <Line
              label={voucher ? `Giảm giá (${voucher.code ?? `#${voucher.id}`})` : "Giảm giá"}
              value={signedVnd(-discount)}
            />
          ) : null}
          <Line label="Thanh toán" value={PAYMENTS[order.paymentMethod.toLowerCase()] ?? order.paymentMethod} />
          <Line label="Tổng cộng" value={vnd(order.totalAmount)} isTotal />
        </View>
      </Card>
      <Card title="Lợi nhuận của cửa hàng" icon={Wallet}>
        <View className="gap-2">
          <Line label="Giá trị đơn" value={vnd(gross)} />
          <Line
            label={gross > 0 ? `Hoa hồng nền tảng (${Math.round((commission / gross) * 100)}%)` : "Hoa hồng nền tảng"}
            value={signedVnd(-commission)}
          />
          <Line label="Cửa hàng nhận" value={vnd(net)} isTotal />
        </View>
      </Card>
    </>
  );
}

interface StopProps {
  icon: LucideIcon;
  label: string;
  name: string;
  place?: string | null;
  look: string;
  ink: string;
}

const Stop = ({ icon: Icon, label, name, place, look, ink }: StopProps) => (
  <View className="flex-row items-center gap-3">
    <View className={`h-10 w-10 items-center justify-center rounded-full ${look}`}>
      <Icon size={18} color={ink} />
    </View>
    <View className="flex-1">
      <Text className="text-[10px] font-bold uppercase tracking-wider" style={{ color: ink }}>
        {label}
      </Text>
      <Text className="mt-0.5 text-[15px] font-bold leading-[21px] text-[#1A1A1A]">{name}</Text>
      {place ? <Text className="text-[13px] font-medium text-gray-500">{place}</Text> : null}
    </View>
  </View>
);

const Count = ({ of }: { of: number }) => (
  <View className="rounded-full bg-[#1A1A1A] px-3 py-1">
    <Text className="text-[11px] font-bold text-white">{of} món</Text>
  </View>
);

const Line = ({ label, value, isTotal }: { label: string; value: string; isTotal?: boolean }) => (
  <View
    className={`flex-row items-center justify-between gap-4 ${isTotal ? "mt-1 border-t border-gray-100 pt-3" : ""}`}
  >
    <Text className={isTotal ? "text-[15px] font-bold text-gray-900" : "text-[13px] font-medium text-gray-500"}>
      {label}
    </Text>
    <Text
      className={
        isTotal ? "font-anton text-xl font-bold leading-[30px] text-lime-600" : "text-[13px] font-bold text-gray-900"
      }
    >
      {value}
    </Text>
  </View>
);
