import React from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import type { Cart } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { Check, ChefHat, ImageWithFallback, MotiView, Store, Trash } from "@repo/ui";
import { sileo } from "@/components/DynamicIslandToast";

interface CartItemCardProps {
  cart: Cart;
  isEditMode: boolean;
  isSelected: boolean;
  onToggleSelection: (cartId: number) => void;
  onCardPress: (restaurantId: number, cartId: number) => void;
  onDeleteSingle: (cartId: number) => void;
  isDeleting: boolean;
}

/** One basket (restaurant) in the global cart: preview photo, item count, subtotal. */
export default function CartItemCard({
  cart,
  isEditMode,
  isSelected,
  onToggleSelection,
  onCardPress,
  onDeleteSingle,
  isDeleting,
}: CartItemCardProps) {
  const itemCount = cart.cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.cartItems.reduce((sum, item) => sum + item.totalPrice, 0);
  const itemNames = cart.cartItems.map((item) => item.dish.name).join(", ");
  const previewImage = cart.cartItems[0]?.dish?.image || "";
  const isClosed = !!cart.restaurant.status && cart.restaurant.status !== "OPEN";

  const handlePress = () => {
    if (isEditMode) return onToggleSelection(cart.id);
    if (isClosed) {
      sileo.error({ actionType: "store_closed", description: cart.restaurant.name });
      return;
    }
    onCardPress(cart.restaurant.id, cart.id);
  };

  return (
    <MotiView
      from={{ opacity: 0, translateX: 0 }}
      animate={{ opacity: 1, translateX: 0 }}
      exit={{ opacity: 0, translateX: 40, scale: 0.95 }}
      transition={{ type: "timing", duration: 300 }}
    >
      <Pressable onPress={handlePress} className="relative w-full active:scale-[0.98]" style={{ height: 140 }}>
        <View
          className={`absolute inset-0 flex-row overflow-hidden rounded-[40px] ${isSelected ? "bg-lime-50/50" : "bg-white"}`}
          style={{ shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 25, elevation: 3 }}
        >
          <View className="relative w-36 h-full overflow-hidden">
            <ImageWithFallback
              src={previewImage}
              placeholderMode="horizontal"
              className="w-full h-full"
              contentFit="cover"
              style={isClosed ? { opacity: 0.6 } : undefined}
            />
            {!isClosed && (
              <View className="absolute top-3 left-3 flex-row items-center gap-1.5 bg-white/95 pl-1 pr-2.5 py-1 rounded-3xl border border-primary/10">
                <View className="w-5 h-5 rounded-full bg-primary/10 items-center justify-center">
                  <ChefHat size={12} color="#78C841" strokeWidth={3} />
                </View>
                <Text className="text-[10px] font-black font-anton uppercase text-primary">{itemCount} ITEMS</Text>
              </View>
            )}
          </View>

          <View className="flex-1 p-4 justify-between min-w-0 pr-12">
            <View className="gap-0.5">
              <View className="flex-row items-center gap-1.5 mb-1">
                <Store size={12} color="#78C841" />
                <Text className="text-[8px] font-black uppercase tracking-widest text-gray-400">Store</Text>
              </View>
              <Text
                numberOfLines={1}
                className="font-bold text-gray-700 text-base tracking-tight"
                style={{ opacity: isClosed ? 0.6 : 1 }}
              >
                {cart.restaurant.name}
              </Text>
              <Text numberOfLines={1} className="text-[10px] text-gray-400 font-medium italic opacity-60">
                {itemNames}
              </Text>
            </View>

            <View className="border-t border-gray-50 pt-2.5">
              <Text className="text-[8px] font-black text-gray-400 uppercase tracking-[2px] mb-1 opacity-50">Subtotal</Text>
              <Text className="text-xl font-anton font-semibold text-gray-700" style={{ opacity: isClosed ? 0.6 : 1 }}>
                {formatVnd(subtotal)}
              </Text>
            </View>
          </View>
        </View>

        {isClosed && (
          <View className="absolute top-6 -left-2 z-20 flex-row items-center gap-2 bg-red-600 pl-4 pr-5 py-2 rounded-r-2xl border-y border-r border-white/20" pointerEvents="none">
            <Store size={14} color="#fff" strokeWidth={3} />
            <Text className="text-[12px] font-black font-anton uppercase tracking-widest text-white">CLOSED</Text>
          </View>
        )}

        {isEditMode && (
          <Pressable
            onPress={() => onToggleSelection(cart.id)}
            className={`absolute top-3 right-3 z-10 w-8 h-8 rounded-full items-center justify-center ${isSelected ? "bg-lime-500" : "bg-gray-100"}`}
          >
            {isSelected ? <Check size={16} color="#fff" strokeWidth={4} /> : null}
          </Pressable>
        )}

        {!isEditMode && (
          <Pressable
            onPress={() => onDeleteSingle(cart.id)}
            disabled={isDeleting}
            className="absolute top-3 right-3 z-10 w-9 h-9 rounded-2xl bg-gray-100/80 items-center justify-center active:bg-red-50"
          >
            {isDeleting ? <ActivityIndicator size="small" color="#F87171" /> : <Trash size={16} color="#9CA3AF" />}
          </Pressable>
        )}
      </Pressable>
    </MotiView>
  );
}
