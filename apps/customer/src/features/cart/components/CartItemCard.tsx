import React, { memo } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Easing, LinearTransition } from "react-native-reanimated";
import type { Cart } from "@repo/types";
import { formatVnd } from "@repo/lib";
import { ClosedRibbon } from "@/components/ui/ClosedRibbon";
import { CLOSED_PHOTO, COLOR_BLEND } from "@/shared/closedPhoto";
import { Check, ChefHat, ChevronRight, ImageWithFallback, MotiView, Store, Trash, Pressable } from "@repo/ui";
import { sileo } from "@repo/app-ui";
import { useIsSelected, type Selection } from "@/shared/selection";

interface CartItemCardProps {
  cart: Cart;
  isEditMode: boolean;
  selection: Selection<number>;
  onCardPress: (restaurantId: number, cartId: number) => void;
  onDeleteSingle: (cartId: number) => void;
  isDeleting: boolean;
}

/** One basket (restaurant) in the global cart: preview photo, item count, subtotal. */
const CartItemCard = memo(function CartItemCard({
  cart,
  isEditMode,
  selection,
  onCardPress,
  onDeleteSingle,
  isDeleting,
}: CartItemCardProps) {
  const isSelected = useIsSelected(selection, cart.id);
  const itemCount = cart.cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.cartItems.reduce((sum, item) => sum + item.totalPrice, 0);
  const itemNames = cart.cartItems.map((item) => item.dish.name).join(", ");
  const previewImage = cart.cartItems[0]?.dish?.image || "";
  const isClosed = !!cart.restaurant.status && cart.restaurant.status !== "OPEN";

  const handlePress = () => {
    if (isEditMode) return selection.toggle(cart.id);
    if (isClosed) {
      sileo.error({ actionType: "store_closed", description: cart.restaurant.name });
      return;
    }
    onCardPress(cart.restaurant.id, cart.id);
  };

  return (
    <MotiView
      layout={LinearTransition.springify().damping(26).stiffness(200)}
      animate={{ opacity: 1, translateX: 0, scale: 1 }}
      exit={{ opacity: 0, translateX: 40, scale: 0.95 }}
      exitTransition={{ type: "timing", duration: 400, easing: Easing.bezier(0.32, 0, 0.67, 0) }}
    >
      <Pressable onPress={handlePress} className="relative w-full active:scale-[0.98]" style={{ height: 140 }}>
        <View
          className={`absolute inset-0 flex-row overflow-hidden rounded-[40px] ${isSelected ? "bg-lime-50/50" : "bg-white"}`}
          style={{
            boxShadow: isSelected
              ? "0 0 20px rgba(0,0,0,0.06), 0 0 15px rgba(132,204,22,0.08)"
              : "0 4px 25px rgba(0,0,0,0.08)",
          }}
        >
          <View className="relative w-36 h-full overflow-hidden">
            <ImageWithFallback
              src={previewImage}
              placeholderMode="horizontal"
              className="w-full h-full"
              contentFit="cover"
              style={isClosed ? CLOSED_PHOTO : undefined}
            />
            <View
              className={`absolute inset-0 ${isClosed ? "bg-primary/10" : "bg-black/5"}`}
              style={isClosed ? COLOR_BLEND : undefined}
            />
            {!isClosed && (
              <View className="absolute top-3 left-3 flex-row items-center gap-1.5 bg-white/95 pl-1 pr-2.5 py-1 rounded-3xl border border-primary/10">
                <View className="w-5 h-5 rounded-full bg-primary/10 items-center justify-center">
                  <ChefHat size={12} color="#78C841" strokeWidth={3} />
                </View>
                <Text className="text-[10px] font-black font-anton uppercase tracking-wide text-primary">
                  {itemCount} ITEMS
                </Text>
              </View>
            )}
          </View>

          <View className="flex-1 p-4 justify-between min-w-0 pr-12">
            <View className="gap-0.5">
              <View className="flex-row items-center gap-1.5 mb-1">
                <Store size={12} color={isClosed ? "#ABABAB" : "#78C841"} />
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
              <Text className="text-[8px] font-black text-gray-400 uppercase tracking-[2px] mb-1 opacity-50">
                Subtotal
              </Text>
              <Text
                className="text-xl leading-6 font-anton font-semibold tracking-tight text-gray-700"
                style={{ opacity: isClosed ? 0.6 : 1 }}
              >
                {formatVnd(subtotal)}
              </Text>
            </View>
          </View>
        </View>

        {isClosed && <ClosedRibbon side="left" top={24} />}

        {isEditMode && (
          <Pressable
            onPress={() => selection.toggle(cart.id)}
            className={`absolute top-3 right-3 z-10 w-8 h-8 rounded-full items-center justify-center ${isSelected ? "bg-lime-500" : "bg-gray-100"}`}
          >
            {isSelected ? <Check size={16} color="#fff" strokeWidth={4} /> : null}
          </Pressable>
        )}

        {!isEditMode && !isClosed && (
          <View pointerEvents="none" className="absolute bottom-3 right-3 z-10 w-9 h-9 items-center justify-center">
            <ChevronRight size={16} color="#1A1A1A" strokeWidth={3} />
          </View>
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
});

export default CartItemCard;
