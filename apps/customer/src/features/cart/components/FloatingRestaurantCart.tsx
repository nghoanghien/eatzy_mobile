import React, { useState } from "react";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatVnd } from "@repo/lib";
import { useCartStore } from "@repo/store";
import { ChevronRight, MotiView, AnimatePresence, ShoppingBag, useLoading, Pressable } from "@repo/ui";
import { GreenSheet } from "@/components/ui/GreenSheet";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useFlyTarget } from "@/components/fly/flyToCart";
import { useRestaurantCart } from "../hooks/useCart";
import CartItemRow from "./CartItemRow";

interface FloatingRestaurantCartProps {
  restaurantId: string | number;
  restaurantName?: string;
}

/** Bottom "view cart" bar on the restaurant page + the cart sheet it opens. */
export default function FloatingRestaurantCart({ restaurantId, restaurantName }: FloatingRestaurantCartProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { show } = useLoading();
  const numericId = typeof restaurantId === "string" ? Number(restaurantId) : restaurantId;
  const { cartItems, totalItems, totalPrice, updateItemQuantity, removeItem, isUpdating, isLoading } =
    useRestaurantCart(numericId);
  const setActiveRestaurant = useCartStore((s) => s.setActiveRestaurant);
  const [isOpen, setIsOpen] = useState(false);
  const fabRef = useFlyTarget("local-cart-fab");

  useMobileBackHandler(isOpen, () => setIsOpen(false));

  const handleCheckout = () => {
    show("Preparing your order...");
    setIsOpen(false);
    setActiveRestaurant(String(restaurantId));
    setTimeout(() => router.push("/checkout"), 500);
  };

  const handleDecrement = async (itemId: number, qty: number) => {
    if (qty <= 1) await removeItem(itemId);
    else await updateItemQuantity(itemId, qty - 1);
  };

  if (isLoading) return null;

  return (
    <>
      {/* Always-mounted landing spot for the fly-to-cart ghost (the bar itself mounts after the first item) */}
      <View
        ref={fabRef}
        collapsable={false}
        pointerEvents="none"
        className="absolute left-4 w-10 h-10 opacity-0"
        style={{ bottom: 14 + Math.max(insets.bottom - 8, 0) }}
      />
      <AnimatePresence>
        {!isOpen && cartItems.length > 0 && (
          <MotiView
            key="floating-cart"
            from={{ translateY: 100, opacity: 0 }}
            animate={{ translateY: 0, opacity: 1 }}
            exit={{ translateY: 100, opacity: 0 }}
            transition={{ type: "spring", damping: 18, stiffness: 120 }}
            className="absolute bottom-0 left-0 right-0 z-50"
          >
            <Pressable
              onPress={() => setIsOpen(true)}
              className="bg-primary rounded-t-[32px] px-4 flex-row items-center justify-between active:opacity-90"
              style={{
                // Only the strip above the system bar counts as the bar, with everything in the middle of it
                height: 68 + Math.max(insets.bottom - 8, 0),
                paddingBottom: Math.max(insets.bottom - 8, 0),
                boxShadow: "0 -10px 20px rgba(0,0,0,0.06)",
              }}
            >
              <View className="flex-row items-center gap-4">
                <View>
                  <View className="w-10 h-10 rounded-full bg-black/10 items-center justify-center">
                    <ShoppingBag size={20} color="#1A1A1A" />
                  </View>
                  <View className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white items-center justify-center border-2 border-primary">
                    <Text className="text-[#154D1B] font-bold text-[10px]">{totalItems}</Text>
                  </View>
                </View>
                <Text className="font-anton font-bold text-lg text-[#1A1A1A]">{formatVnd(totalPrice)}</Text>
              </View>

              <View className="flex-row items-center gap-2 bg-black/10 px-4 py-2.5 rounded-2xl">
                <Text className="text-[13px] font-anton font-bold uppercase text-[#1A1A1A]">Details</Text>
                <ChevronRight size={16} color="#1A1A1A" strokeWidth={3} />
              </View>
            </Pressable>
          </MotiView>
        )}
      </AnimatePresence>

      <GreenSheet
        visible={isOpen}
        onClose={() => setIsOpen(false)}
        title={restaurantName || "MY CART"}
        badge={`${cartItems.length} ITEMS`}
        subtitle="CHECKOUT NOW"
      >
        <ScrollView
          className="flex-grow-0 px-3"
          contentContainerStyle={{ paddingVertical: 16 }}
          showsVerticalScrollIndicator={false}
        >
          {cartItems.map((item, idx) => (
            <View key={item.id} className={idx > 0 ? "border-t border-gray-100" : ""}>
              <CartItemRow
                item={item}
                isFirst={idx === 0}
                isLast={idx === cartItems.length - 1}
                disabled={isUpdating}
                onIncrement={(id, q) => void updateItemQuantity(id, q + 1)}
                onDecrement={(id, q) => void handleDecrement(id, q)}
              />
            </View>
          ))}
        </ScrollView>

        <View className="p-1">
          <View className="bg-[#E4F8D5] rounded-[30px] p-1">
            <View className="flex-row items-center justify-between px-4 py-1.5">
              <Text className="text-sm font-bold text-[#154D1B]">Subtotal</Text>
              <View className="flex-row items-baseline">
                <Text className="font-anton text-[28px] leading-[30px] tracking-tighter text-[#154D1B]">
                  {Math.floor(totalPrice / 1000)}
                  <Text className="text-[14px] text-[#154D1B]/30">.000</Text>
                </Text>
                <Text className="font-anton text-[12px] text-[#154D1B] ml-1 opacity-60">VND</Text>
              </View>
            </View>
            <Pressable
              onPress={handleCheckout}
              disabled={cartItems.length === 0 || isUpdating}
              className="h-[56px] bg-primary rounded-full flex-row items-center justify-center gap-2.5 active:scale-[0.98]"
              style={{
                boxShadow: "0 12px 30px rgba(0,0,0,0.15)",
                opacity: cartItems.length === 0 || isUpdating ? 0.6 : 1,
              }}
            >
              {isUpdating && <ActivityIndicator color="#154D1B" />}
              <Text className="text-lg font-anton font-black uppercase text-[#154D1B]">
                {isUpdating ? "Updating..." : "Checkout"}
              </Text>
              {!isUpdating && <ChevronRight size={20} color="#154D1B" strokeWidth={3} />}
            </Pressable>
          </View>
        </View>
      </GreenSheet>
    </>
  );
}
