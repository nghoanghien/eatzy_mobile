import React, { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { useCartStore } from "@repo/store";
import { formatVnd } from "@repo/lib";
import { Banknote, ChevronRight, FileText, MapPin, MotiView, Package, Store, Tag } from "@repo/ui";
import { Scrim } from "@/components/ui/Scrim";
import { useRestaurantCart } from "@/features/cart/hooks/useCart";

const CARD = "bg-white rounded-[28px] overflow-hidden border border-gray-100/50";
const SMALL_SHADOW = { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" } as const;
const CARD_SHADOW = { boxShadow: "0 4px 20px rgba(0,0,0,0.03)" } as const;

/** Tappable delivery address card (opens the map picker). */
export function AddressCard({ value, onPress }: { value: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} className={`${CARD} active:scale-[0.99]`} style={CARD_SHADOW}>
      <View className="px-6 py-5 border-b border-gray-50 flex-row items-center justify-between bg-gray-50/30">
        <View className="flex-row items-center gap-2">
          <MapPin size={20} color="#9CA3AF" />
          <Text className="text-base font-bold text-[#1A1A1A]">Delivery Address</Text>
        </View>
        <View className="flex-row items-center gap-1">
          <Text className="text-lime-600 font-bold text-[12px]">Change</Text>
          <ChevronRight size={16} color="#65A30D" strokeWidth={3} />
        </View>
      </View>
      <View className="p-4 pt-0 flex-row items-center gap-3">
        <View className="w-10 h-10 rounded-2xl bg-lime-100 items-center justify-center">
          <MapPin size={20} color="#78C841" />
        </View>
        <View className="flex-1 min-w-0">
          {/* Brief lime highlight whenever the address changes (web: framer highlight) */}
          <View className="py-2 border-b border-gray-100 min-h-[40px] justify-center">
            <MotiView
              key={value}
              from={{ backgroundColor: "rgba(132,204,22,0.45)" }}
              animate={{ backgroundColor: "rgba(132,204,22,0)" }}
              transition={{ type: "timing", duration: 1200 }}
              className="px-2 py-0.5 rounded-lg overflow-hidden"
            >
              <Text numberOfLines={1} className={`text-[14px] font-bold ${value ? "text-[#1A1A1A]" : "text-gray-300"}`}>
                {value || "Choose your delivery address"}
              </Text>
            </MotiView>
          </View>
          <Text className="mt-2 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            Tap to search address on map
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

/** Free-text note for the driver. */
export function NotesInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [isFocused, setIsFocused] = useState(false);
  return (
    <View className={CARD} style={CARD_SHADOW}>
      <View className="px-6 py-5 flex-row items-center gap-2">
        <FileText size={20} color="#9CA3AF" />
        <Text className="text-base font-bold text-[#1A1A1A]">Driver Notes</Text>
      </View>
      <View className="p-5 pt-0 flex-row items-start gap-3">
        <View className="w-10 h-10 rounded-2xl bg-orange-100 items-center justify-center">
          <FileText size={20} color="#EA580C" />
        </View>
        <View className="flex-1">
          <TextInput
            value={value}
            onChangeText={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            multiline
            numberOfLines={3}
            placeholder="Example: Call before arrival, don't ring the bell"
            placeholderTextColor="#D1D5DB"
            textAlignVertical="top"
            className={`text-[14px] ${value ? "font-bold" : "font-normal"} text-[#1A1A1A] py-2 border-b ${isFocused ? "border-orange-500" : "border-gray-100"} min-h-[79px]`}
          />
          <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-2">
            Information will be shown to the driver
          </Text>
        </View>
      </View>
    </View>
  );
}

/** One-line voucher summary that opens the voucher sheet. */
export function PromoSummary({
  selectedDiscountValue,
  selectedShippingValue,
  hasVoucher,
  onPress,
}: {
  selectedDiscountValue: number;
  selectedShippingValue: number;
  hasVoucher: boolean;
  onPress: () => void;
}) {
  const totalSaved = selectedDiscountValue + selectedShippingValue;
  return (
    <Pressable
      onPress={onPress}
      className={`${CARD} p-5 flex-row items-center justify-between active:bg-gray-50`}
      style={CARD_SHADOW}
    >
      <View className="flex-row items-center gap-3 flex-1">
        <View className="w-10 h-10 rounded-2xl bg-orange-50 border border-orange-100 items-center justify-center">
          <Tag size={20} color="#EA580C" />
        </View>
        <View className="flex-1">
          <Text className="font-bold text-[#1A1A1A] text-[15px]">Offers & Vouchers</Text>
          {hasVoucher ? (
            <Text className="text-[13px] font-bold text-lime-600">Applied, saved {formatVnd(totalSaved)}</Text>
          ) : (
            <Text className="text-[13px] text-gray-400 font-medium">Select the best offer for you</Text>
          )}
        </View>
      </View>
      <ChevronRight size={20} color="#9CA3AF" />
    </Pressable>
  );
}

/** Items of the active restaurant cart. */
export function OrderSummaryList() {
  const activeRestaurantId = useCartStore((s) => s.activeRestaurantId);
  const restaurantId = activeRestaurantId ? Number(activeRestaurantId) : null;
  const { cartItems, isLoading } = useRestaurantCart(restaurantId);

  return (
    <View className="bg-white rounded-[32px] overflow-hidden border border-gray-100/50" style={CARD_SHADOW}>
      <View className="px-4 py-5 border-b border-gray-50 flex-row items-center justify-between bg-gray-50/30">
        <View className="flex-row items-center gap-2">
          <Package size={20} color="#9CA3AF" />
          <Text className="text-base font-bold text-[#1A1A1A]">Order Items</Text>
        </View>
        {!isLoading && (
          <Text className="text-xs font-bold bg-[#1A1A1A] text-white px-2.5 py-1 rounded-lg overflow-hidden">
            {cartItems.reduce((acc, item) => acc + item.quantity, 0)} items
          </Text>
        )}
      </View>

      <View className="p-2 pt-0 gap-1">
        {isLoading ? (
          <Text className="text-base p-6 text-center text-gray-400">Loading...</Text>
        ) : cartItems.length === 0 ? (
          <Text className="text-base p-6 text-center text-gray-400 font-medium">Your cart is empty</Text>
        ) : (
          cartItems.map((item) => {
            const optionNames = Array.from(
              new Map((item.cartItemOptions ?? []).map((opt) => [opt.menuOption?.id || opt.id, opt])).values(),
            )
              .map((opt) => opt.menuOption?.name)
              .join(", ");
            return (
              <View key={item.id} className="flex-row items-center justify-between p-3">
                <View className="flex-row items-center gap-4 flex-1 min-w-0">
                  <View
                    className="w-10 h-10 rounded-[14px] bg-gray-100 items-center justify-center"
                    style={SMALL_SHADOW}
                  >
                    <Text className="text-[#1A1A1A] font-anton font-bold text-lg">{item.quantity}x</Text>
                  </View>
                  <View className="flex-1 min-w-0">
                    <Text numberOfLines={1} className="font-bold text-[#1A1A1A] text-[15px] leading-[19px]">
                      {item.dish?.name}
                    </Text>
                    <Text
                      numberOfLines={2}
                      className={`text-[11px] leading-[18px] text-gray-400 font-medium mt-0.5 ${optionNames ? "italic" : ""}`}
                    >
                      {optionNames || "Standard option"}
                    </Text>
                  </View>
                </View>
                <Text className="font-bold text-[#1A1A1A] text-sm ml-2">{formatVnd(item.dish?.price ?? 0)}</Text>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

interface CheckoutSummaryProps {
  subtotal: number;
  baseFee: number;
  discount: number;
  shippingDiscount?: number;
  isLoadingFee?: boolean;
  isOverDistance?: boolean;
}

/** Bill breakdown with the payable total. */
export function CheckoutSummary({
  subtotal,
  baseFee,
  discount,
  shippingDiscount = 0,
  isLoadingFee = false,
  isOverDistance = false,
}: CheckoutSummaryProps) {
  return (
    <View className="bg-white rounded-[32px] overflow-hidden border border-gray-100/50" style={CARD_SHADOW}>
      <View className="px-4 py-5 flex-row items-center gap-2">
        <Banknote size={20} color="#9CA3AF" />
        <Text className="text-base font-bold text-[#1A1A1A]">Payment Details</Text>
      </View>

      <View className="p-4 pt-0 gap-2">
        <View className="flex-row justify-between items-center">
          <Text className="text-gray-500 font-medium text-sm">Subtotal</Text>
          <Text className="font-bold text-gray-900 text-sm">{formatVnd(subtotal)}</Text>
        </View>

        <View className="flex-row justify-between items-center">
          <Text className="text-gray-500 font-medium text-sm">Delivery Fee</Text>
          {isLoadingFee ? (
            <ActivityIndicator size="small" color="#9CA3AF" />
          ) : isOverDistance ? (
            <Text className="font-semibold text-orange-500 text-sm">Distance too far</Text>
          ) : (
            <Text className="font-bold text-gray-900 text-sm">{formatVnd(baseFee)}</Text>
          )}
        </View>

        {shippingDiscount > 0 && !isOverDistance && (
          <View className="flex-row justify-between items-center">
            <Text className="text-gray-500 font-medium text-sm">Shipping Discount</Text>
            <Text className="font-bold text-danger text-sm">-{formatVnd(shippingDiscount)}</Text>
          </View>
        )}

        {discount > 0 && (
          <View className="flex-row justify-between items-center">
            <Text className="text-gray-500 font-medium text-sm">Order Discount</Text>
            <Text className="font-bold text-danger text-sm">-{formatVnd(discount)}</Text>
          </View>
        )}

        <View className="h-px bg-gray-100 my-2" />

        <View className="flex-row justify-between items-center pt-2">
          <Text className="font-bold text-[#1A1A1A] text-base">Total Amount</Text>
          <View className="items-end">
            {isLoadingFee ? (
              <View className="h-9 w-24 bg-gray-100 rounded-lg" />
            ) : isOverDistance ? (
              <Text className="font-anton text-3xl text-orange-500">---</Text>
            ) : (
              <Text className="font-anton text-3xl text-primary">
                {formatVnd(Math.max(0, subtotal + (baseFee - shippingDiscount) - discount))}
              </Text>
            )}
            <Text className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">VAT Included</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

/** Chip shown in the page header linking back to the restaurant. */
export function RestaurantPill({ name, slug, id }: { name?: string; slug?: string | null; id?: number | null }) {
  const router = useRouter();
  if (!name) return null;
  return (
    <Pressable
      onPress={() => router.push(`/restaurants/${slug || id}`)}
      className="flex-row items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-primary self-start max-w-full overflow-hidden active:scale-95"
      style={{ boxShadow: "0 4px 6px -1px rgba(132,204,22,0.2), 0 2px 4px -2px rgba(132,204,22,0.2)" }}
    >
      <Scrim to="tr" from="rgba(255,255,255,0.2)" />
      <View className="w-6 h-6 rounded-lg bg-white/25 items-center justify-center">
        <Store size={13} color="#fff" strokeWidth={2.5} />
      </View>
      <Text numberOfLines={1} className="text-[12px] font-semibold tracking-tight text-white flex-shrink">
        {name}
      </Text>
      <ChevronRight size={12} color="rgba(255,255,255,0.6)" strokeWidth={3} />
    </Pressable>
  );
}
