import React, { useState } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import type { OrderResponse } from "@repo/types";
import { formatVnd, personPhoto } from "@repo/lib";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  DottedText,
  FileText,
  ImageWithFallback,
  MapPin,
  MotiView,
  Package,
  ShieldCheck,
  Star,
  Store,
  Ticket,
  User,
  Pressable,
} from "@repo/ui";
import { Scrim } from "../ui/Scrim";
import { useIsTablet } from "../ui/wide";
import { paymentStateOf } from "./paymentState";

const SHADOW = { boxShadow: "0 4px 25px rgba(0,0,0,0.04)" } as const;
const SMALL_SHADOW = { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" } as const;

export function CancellationAlert({ reason }: { reason?: string }) {
  return (
    <View
      className="bg-red-50 border border-red-100 rounded-[40px] p-6 flex-row items-start gap-5"
      style={{ boxShadow: "0 4px 25px rgba(239,68,68,0.06)" }}
    >
      <View className="w-12 h-12 rounded-2xl bg-red-100 items-center justify-center">
        <AlertTriangle size={24} color="#DC2626" />
      </View>
      <View className="flex-1">
        <Text className="font-anton text-lg text-red-700 uppercase tracking-tight">ORDER CANCELLED</Text>
        <Text className="text-sm text-red-600/80 font-medium mt-1 leading-5">
          Reason: <Text className="font-bold">{reason || "No specific reason provided"}</Text>
        </Text>
      </View>
    </View>
  );
}

interface RestaurantCardProps {
  restaurant?: OrderResponse["restaurant"] | null;
  /** Opens its page, where there is one. */
  onPress?: () => void;
  /** Shown when the order comes without the rating of the restaurant. */
  noRating?: string;
}

export function RestaurantCard({ restaurant, onPress, noRating }: RestaurantCardProps) {
  if (!restaurant) return null;
  const rating = restaurant.averageRating?.toFixed(1) || noRating;
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      className="relative bg-white rounded-[36px] overflow-hidden border border-gray-100/50 active:scale-[0.98]"
      style={[{ minHeight: 160 }, SHADOW]}
    >
      <View className="absolute inset-0">
        <ImageWithFallback
          src={restaurant.imageUrl || ""}
          placeholderMode="horizontal"
          className="w-full h-full"
          contentFit="cover"
        />
        <Scrim to="t" from="rgba(0,0,0,0.9)" via="rgba(0,0,0,0.4)" end="rgba(0,0,0,0)" />
        <Scrim to="b" from="rgba(0,0,0,0.2)" end="rgba(0,0,0,0)" />
      </View>
      <View className="flex-1 p-6 justify-between" style={{ minHeight: 160 }}>
        <View className="flex-row justify-between items-start">
          <View className="p-2 rounded-2xl bg-white/10 border border-white/20">
            <Store size={16} color="#fff" />
          </View>
          {rating ? (
            <View className="flex-row items-center gap-1.5 bg-white/95 px-3 py-1.5 rounded-2xl">
              <Star size={16} color="#FBBF24" fill="#FBBF24" />
              <Text className="text-[15px] font-anton text-amber-700">{rating}</Text>
            </View>
          ) : null}
        </View>
        <View className="gap-1.5">
          <Text numberOfLines={1} className="font-anton text-2xl leading-[30px] text-white uppercase">
            {restaurant.name}
          </Text>
          {onPress ? (
            <View className="flex-row items-center gap-2 pt-1">
              <DottedText
                className="text-[10px] font-black text-white/80 uppercase tracking-widest"
                dotsClassName="border-white/50"
              >
                View Restaurant
              </DottedText>
              <View className="w-4 h-4 rounded-full bg-white/20 items-center justify-center">
                <ChevronRight size={10} color="#fff" />
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

interface DriverCardProps {
  driver?: OrderResponse["driver"] | null;
  /** Shown when the order comes without the rating and the reviews of the driver. */
  noRating?: { rating: string; reviews: string };
}

export function DriverCard({ driver: d, noRating }: DriverCardProps) {
  if (!d) {
    return (
      <View
        className="bg-white rounded-[36px] p-5 border border-gray-100/50 items-center justify-center text-center"
        style={[{ minHeight: 160 }, SHADOW]}
      >
        <View className="w-12 h-12 rounded-2xl bg-gray-50 items-center justify-center mb-3 border border-gray-100/50">
          <User size={24} color="#D1D5DB" />
        </View>
        <Text className="text-[10px] font-black text-gray-400 uppercase tracking-[2px] mb-1">Driver</Text>
        <Text className="font-anton text-xl text-gray-300 uppercase tracking-wide">NO DRIVER ASSIGNED</Text>
        <Text className="text-[10px] text-gray-400 font-medium mt-1">Order is waiting for coordination</Text>
      </View>
    );
  }

  const rating = d.averageRating || noRating?.rating;
  const reviews = d.completedTrips || noRating?.reviews;

  return (
    <View
      className="bg-white rounded-[40px] p-5 border border-gray-100/50 justify-center"
      style={[{ minHeight: 160 }, SHADOW]}
    >
      <View className="flex-row items-stretch">
        <View className="flex-[2] items-center justify-center">
          <View>
            <View
              className="w-20 h-20 rounded-full border border-gray-100 overflow-hidden"
              style={{ boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)" }}
            >
              <ImageWithFallback
                src={personPhoto(d.avatarUrl, d.name)}
                placeholderMode="avatar"
                className="w-full h-full"
                contentFit="cover"
              />
            </View>
            <View className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-pink-600 border-2 border-white items-center justify-center">
              <ShieldCheck size={12} color="#fff" />
            </View>
          </View>
          <Text className="mt-2 text-base font-bold text-[#1A1A1A]">{d.name.split(" ").pop()}</Text>
        </View>

        <View className="flex-1 justify-center py-1">
          {rating ? (
            <View className="flex-row items-center gap-1 mb-0.5">
              <Text className="font-anton text-[22px] text-[#1A1A1A]">{parseFloat(String(rating)).toFixed(2)}</Text>
              <Star size={14} color="#1A1A1A" fill="#1A1A1A" />
            </View>
          ) : null}
          {reviews ? (
            <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-tight">{reviews} Reviews</Text>
          ) : null}
          {rating || reviews ? <View className="h-px w-full bg-gray-100 my-3" /> : null}
          <Text numberOfLines={1} className="font-anton text-[18px] leading-[22px] tracking-tight text-[#1A1A1A]">
            {d.vehicleLicensePlate || "---"}
          </Text>
          <Text numberOfLines={1} className="text-[9px] text-gray-500 font-bold">
            {d.vehicleDetails || "Vehicle"}
          </Text>
        </View>
      </View>
    </View>
  );
}

export function OrderItemsList({ order }: { order: OrderResponse }) {
  return (
    <View className="bg-white rounded-[28px] overflow-hidden border border-gray-100/50" style={SHADOW}>
      <View className="px-6 py-4 border-b border-gray-50 flex-row items-center justify-between bg-gray-50/30">
        <View className="flex-row items-center gap-3">
          <Package size={20} color="#9CA3AF" />
          <Text className="text-lg font-bold text-[#1A1A1A]">Item Details</Text>
        </View>
        <Text className="text-xs font-bold bg-[#1A1A1A] text-white px-3 py-1 rounded-lg overflow-hidden">
          {order.orderItems?.length ?? 0} {order.orderItems?.length === 1 ? "item" : "items"}
        </Text>
      </View>

      <View className="p-1 pt-0">
        {order.orderItems?.map((item, idx) => {
          const options = Array.from(
            new Map((item.orderItemOptions ?? []).map((o) => [o.menuOption?.id || o.id, o.menuOption?.name])).values(),
          )
            .filter(Boolean)
            .join(", ");
          return (
            <View key={idx} className="flex-row items-center justify-between p-3.5">
              <View className="flex-row items-center gap-4 flex-1 min-w-0">
                <View className="w-10 h-10 rounded-[14px] bg-gray-100 items-center justify-center" style={SMALL_SHADOW}>
                  <Text className="font-anton font-bold text-lg text-[#1A1A1A]">{item.quantity}x</Text>
                </View>
                <View className="flex-1 min-w-0">
                  <Text numberOfLines={1} className="font-bold text-[#1A1A1A] text-sm leading-[18px]">
                    {item.dish?.name}
                  </Text>
                  {options ? (
                    <Text numberOfLines={2} className="mt-0.5 text-[10px] leading-4 text-gray-400 font-medium italic">
                      {options}
                    </Text>
                  ) : null}
                </View>
              </View>
              <Text className="font-bold text-[#1A1A1A] text-sm ml-2">{formatVnd(item.priceAtPurchase)}</Text>
            </View>
          );
        })}
      </View>

      <View className="p-6 gap-3.5 border-t border-gray-100">
        <Line label="Subtotal" value={formatVnd(order.subtotal)} />
        <Line label="Delivery Fee" value={formatVnd(order.deliveryFee)} />
        {(order.discountAmount ?? 0) > 0 && (
          <View className="gap-1">
            <View className="flex-row justify-between items-center">
              <View className="flex-row items-center gap-1.5">
                <Ticket size={14} color="#EF4444" />
                <Text className="text-sm font-bold text-red-500">Promotion</Text>
              </View>
              <Text className="text-sm font-bold text-red-500">-{formatVnd(order.discountAmount ?? 0)}</Text>
            </View>
            {order.vouchers?.length ? (
              <View className="flex-row flex-wrap items-center gap-2 mt-0.5">
                {order.vouchers.map((v) => (
                  <View key={v.id} className="px-1.5 py-0.5 bg-red-50 border border-red-100 rounded-md">
                    <Text className="text-[9px] font-black uppercase tracking-widest text-red-500">{v.code}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        )}
        <View className="h-px bg-gray-200/50" />
        <View className="flex-row justify-between items-center pt-2">
          <Text className="font-bold text-[#1A1A1A] text-base">Total Payable</Text>
          <Text className="font-anton text-[26px] leading-8 text-primary">{formatVnd(order.totalAmount)}</Text>
        </View>
      </View>
    </View>
  );
}

export function LogisticsInfo({ order }: { order: OrderResponse }) {
  const restaurant = order.restaurant;
  if (!restaurant && !order.deliveryAddress) return null;
  const time = (iso?: string) =>
    iso ? new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : null;

  return (
    <View className="bg-white rounded-[28px] overflow-hidden border border-gray-100/50" style={SHADOW}>
      <View className="px-6 py-4 border-b border-gray-50 flex-row items-center justify-between bg-gray-50/30">
        <View className="flex-row items-center gap-2">
          <MapPin size={20} color="#9CA3AF" />
          <Text className="text-base font-bold text-[#1A1A1A]">Delivery Route</Text>
        </View>
        {(order.distance ?? 0) > 0 && (
          <Text className="text-[11px] font-black text-lime-600 bg-lime-50 px-2.5 py-1 rounded-xl border border-lime-100 overflow-hidden">
            {order.distance?.toFixed(1)} km
          </Text>
        )}
      </View>
      <View className="p-5 flex-row gap-4">
        <View className="items-center">
          <View className="w-8 h-8 rounded-full bg-lime-100 items-center justify-center">
            <View className="w-2.5 h-2.5 rounded-full bg-primary" />
          </View>
          <View className="flex-1 my-1 border-l-2 border-dotted border-gray-300" />
          <View className="w-8 h-8 rounded-full bg-red-100 items-center justify-center">
            <MapPin size={16} color="#EF4444" />
          </View>
        </View>
        <View className="flex-1 justify-between" style={{ minHeight: 100 }}>
          <View>
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-xs font-bold text-primary uppercase tracking-wide">Restaurant</Text>
              {order.preparingAt ? (
                <Text className="text-[10px] text-gray-400 font-bold opacity-70">{time(order.preparingAt)}</Text>
              ) : null}
            </View>
            <Text numberOfLines={1} className="font-bold text-[#1A1A1A] text-sm mb-0.5">
              {restaurant?.name || "Updating..."}
            </Text>
            <Text numberOfLines={1} className="text-xs text-gray-500 font-medium">
              {restaurant?.address || "Address updating..."}
            </Text>
          </View>
          <View className="mt-4">
            <View className="flex-row items-center justify-between mb-1">
              <Text className="text-xs font-bold text-red-500 uppercase tracking-wide">Delivery point</Text>
              {order.deliveredAt ? (
                <Text className="text-[10px] text-gray-400 font-bold opacity-70">{time(order.deliveredAt)}</Text>
              ) : null}
            </View>
            <Text numberOfLines={2} className="font-bold text-[#1A1A1A] text-sm">
              {order.deliveryAddress}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const PAYMENT_LOOKS = {
  PAID: { label: "Paid", box: "bg-lime-50 border-lime-100", text: "text-lime-600", icon: "#65A30D" },
  REFUNDED: { label: "Refunded", box: "bg-blue-50 border-blue-100", text: "text-blue-600", icon: "#2563EB" },
  CANCELLED: { label: "Not charged", box: "bg-gray-50 border-gray-200", text: "text-gray-500", icon: "#6B7280" },
  UNPAID: { label: "Unpaid", box: "bg-orange-50 border-orange-100", text: "text-orange-600", icon: "#EA580C" },
} as const;

export function PaymentSummary({ order }: { order: OrderResponse }) {
  const { label: state, box, text, icon } = PAYMENT_LOOKS[paymentStateOf(order)];
  return (
    <View className="bg-white rounded-[28px] overflow-hidden border border-gray-100/50" style={SHADOW}>
      <View className="px-6 pt-4 flex-row items-center gap-2.5">
        <FileText size={20} color="#9CA3AF" />
        <Text className="text-base font-bold text-[#1A1A1A]">Payment Summary</Text>
      </View>
      <View className="p-6 gap-4">
        <Row icon={<CreditCard size={18} color="#D1D5DB" />} label="Method">
          <Text className="text-sm font-anton font-bold text-[#1A1A1A] uppercase tracking-wide bg-gray-50 px-3 py-1 rounded-lg overflow-hidden border border-gray-100">
            {order.paymentMethod}
          </Text>
        </Row>
        <Row icon={<Clock size={18} color="#D1D5DB" />} label="Placed at">
          <Text className="font-bold text-[#1A1A1A] text-sm">
            {order.createdAt
              ? new Date(order.createdAt).toLocaleString("vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                })
              : "--:--"}
          </Text>
        </Row>
        <View className="pt-3 border-t border-gray-50 flex-row items-center justify-between">
          <View className="flex-row items-center gap-3">
            <Banknote size={18} color="#9CA3AF" />
            <Text className="text-[10px] font-black uppercase tracking-widest text-gray-400">Status</Text>
          </View>
          <View
            className={`flex-row items-center gap-1.5 px-3 py-1 rounded-full border ${box}`}
          >
            <CheckCircle2 size={12} color={icon} strokeWidth={3} />
            <Text className={`text-[10px] font-bold uppercase ${text}`}>
              {state}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

function Row({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <View className="flex-row items-center justify-between">
      <View className="flex-row items-center gap-3">
        {icon}
        <Text className="text-gray-500 font-medium text-sm">{label}</Text>
      </View>
      {children}
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between items-center">
      <Text className="text-gray-500 font-medium text-sm">{label}</Text>
      <Text className="font-bold text-sm text-gray-900">{value}</Text>
    </View>
  );
}

export function OrderNotes({ notes }: { notes: string }) {
  return (
    <View className="bg-[#FFF9E6] p-6 rounded-[28px] border border-[#FFE8A3]/50">
      <View className="flex-row items-center gap-2.5 mb-3">
        <FileText size={18} color="#B45309" />
        <Text className="font-bold uppercase text-[11px] tracking-widest text-amber-700">Customer Notes</Text>
      </View>
      <Text className="text-sm text-amber-900/70 font-medium italic leading-5">&quot;{notes}&quot;</Text>
    </View>
  );
}

export function SafetyDisclaimer() {
  return (
    <View
      className="border border-lime-100/50 p-4 rounded-[24px] overflow-hidden flex-row items-center gap-3"
      style={{ boxShadow: "0 4px 15px rgba(0,0,0,0.02)" }}
    >
      <Scrim to="r" from="#F7FEE7" end="#FFFFFF" />
      <View className="w-8 h-8 rounded-full bg-lime-100 items-center justify-center">
        <ShieldCheck size={16} color="#78C841" />
      </View>
      <Text className="flex-1 text-xs leading-5 text-primary font-medium">
        Orders are protected by <Text className="font-bold">Eatzy Guarantee</Text>.{" "}
        <Text className="font-bold">Learn more</Text>
      </Text>
    </View>
  );
}

const SLIDE_GAP = 16;

/** Restaurant and driver cards, one per page, with dots underneath. */
export function MobileCarousel({ children }: { children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const isTablet = useIsTablet();
  const items = React.Children.toArray(children);
  const slideWidth = width - 24;
  const [current, setCurrent] = useState(0);
  // Wide enough for all of them at once
  if (isTablet)
    return (
      <View className="flex-row gap-4">
        {items.map((child, i) => (
          <View key={i} className="flex-1">
            {child}
          </View>
        ))}
      </View>
    );

  return (
    <View className="gap-1">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={slideWidth + SLIDE_GAP}
        decelerationRate="fast"
        scrollEventThrottle={32}
        onScroll={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / (slideWidth + SLIDE_GAP)))}
        style={{ marginHorizontal: -12 }}
        contentContainerStyle={{ gap: SLIDE_GAP, paddingHorizontal: 12, paddingBottom: 8 }}
      >
        {items.map((child, i) => (
          <View key={i} style={{ width: slideWidth }}>
            {child}
          </View>
        ))}
      </ScrollView>
      <View className="flex-row justify-center gap-2 mt-1">
        {items.map((_, i) => (
          <MotiView
            key={i}
            animate={{ width: current === i ? 24 : 6, backgroundColor: current === i ? "#78C841" : "#E5E7EB" }}
            transition={{ type: "timing", duration: 300 }}
            className="h-1.5 rounded-full"
          />
        ))}
      </View>
    </View>
  );
}
