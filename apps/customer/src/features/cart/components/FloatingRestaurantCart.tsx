import React, { memo, useCallback, useRef } from "react";
import { useIdleReady, useIsFilled, useIsTablet } from "@repo/app-ui";
import { ActivityIndicator, ScrollView, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatVnd } from "@repo/lib";
import { useCartStore } from "@repo/store";
import { ChevronRight, ShoppingBag, Transition, tellOverlay, useOverlayState, Pressable } from "@repo/ui";
import { GreenSheet } from "@/components/ui/GreenSheet";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useFlyTarget } from "@/components/fly/flyToCart";
import { useRestaurantCart } from "../hooks/useCart";
import CartItemRow from "./CartItemRow";

interface FloatingRestaurantCartProps {
  restaurantId: string | number;
  restaurantName?: string;
}

interface CartBarProps {
  name: string;
  isShown: boolean;
  totalItems: number;
  totalPrice: number;
  onPress: () => void;
}

/** Between the button of a tablet and the edges of the screen. */
const CORNER = 28;

/** Changes places with the cart sheet: goes down while that comes up, and the other way round. */
function CartBar({ name, isShown, totalItems, totalPrice, onPress }: CartBarProps) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const underSystemBar = Math.max(insets.bottom - 8, 0);
  // The last dish has been taken out: the bar leaves with what it said before
  const last = useRef({ totalItems, totalPrice });
  if (totalItems > 0) last.current = { totalItems, totalPrice };

  return (
    <View
      collapsable={false}
      className="absolute inset-0 z-50"
      pointerEvents={isShown ? "box-none" : "none"}
      importantForAccessibility={isShown ? "auto" : "no-hide-descendants"}
    >
      <Transition name={name} isOpen={isShown} kind="bottom" closedOpacity={0} stiffness={120} damping={18} isEager>
        {isTablet ? (
          <Pressable
            onPress={onPress}
            accessibilityLabel="My cart"
            pressSpring={{ stiffness: 120, damping: 18 }}
            className="h-[72px] flex-row items-center gap-4 self-end rounded-full bg-primary pl-3 pr-8 active:scale-95"
            style={{
              marginRight: CORNER,
              marginBottom: insets.bottom + CORNER,
              boxShadow: "0 16px 36px rgba(0,0,0,0.22)",
            }}
          >
            <View>
              <View className="h-12 w-12 items-center justify-center rounded-full bg-black/10">
                <ShoppingBag size={24} color="#1A1A1A" />
              </View>
              <View className="absolute -right-1 -top-1 h-6 min-w-[24px] items-center justify-center rounded-full border-2 border-primary bg-white px-1">
                <Text className="text-[11px] font-bold text-[#154D1B]">{last.current.totalItems}</Text>
              </View>
            </View>
            <View>
              <Text className="text-[11px] font-bold uppercase tracking-wider text-[#1A1A1A]/60">My Cart</Text>
              <Text className="font-anton text-lg font-bold leading-[26px] text-[#1A1A1A]">
                {formatVnd(last.current.totalPrice)}
              </Text>
            </View>
          </Pressable>
        ) : (
          <Pressable
            onPress={onPress}
            pressSpring={{ stiffness: 120, damping: 18 }}
            className="bg-primary rounded-t-[32px] px-4 flex-row items-center justify-between active:scale-[0.96]"
            style={{
              // Only the strip above the system bar counts as the bar, with everything in the middle of it
              height: 68 + underSystemBar,
              paddingBottom: underSystemBar,
              boxShadow: "0 -10px 20px rgba(0,0,0,0.06)",
            }}
          >
            <View className="flex-row items-center gap-4">
              <View>
                <View className="w-10 h-10 rounded-full bg-black/10 items-center justify-center">
                  <ShoppingBag size={20} color="#1A1A1A" />
                </View>
                <View className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white items-center justify-center border-2 border-primary">
                  <Text className="text-[#154D1B] font-bold text-[10px]">{last.current.totalItems}</Text>
                </View>
              </View>
              <Text className="font-anton font-bold text-lg text-[#1A1A1A]">{formatVnd(last.current.totalPrice)}</Text>
            </View>

            <View className="flex-row items-center gap-2 bg-black/10 px-4 py-2.5 rounded-2xl">
              <Text className="text-[13px] font-anton font-bold uppercase text-[#1A1A1A]">Details</Text>
              <ChevronRight size={16} color="#1A1A1A" strokeWidth={3} />
            </View>
          </Pressable>
        )}
      </Transition>
    </View>
  );
}

/** As high as the dishes will be, so that the sheet keeps its height. */
function RowsWaiting({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          className={`flex-row gap-5 ${i > 0 ? "border-t border-gray-100 pt-5" : ""} ${i < count - 1 ? "pb-5" : ""}`}
        >
          <View className="h-20 w-20 rounded-[28px] bg-gray-100" />
          <View className="flex-1 gap-3 pt-1">
            <View className="h-4 w-3/4 rounded-md bg-gray-100" />
            <View className="h-3 w-1/2 rounded-md bg-gray-100" />
          </View>
        </View>
      ))}
    </>
  );
}

/** Does not know whether the sheet is open, so that opening and closing leave the dishes alone. */
const CartSheetContent = memo(function CartSheetContent({
  restaurantId,
  onCheckout,
}: {
  restaurantId: number;
  onCheckout: () => void;
}) {
  const { cartItems, totalPrice, updateItemQuantity, removeItem, isUpdating } = useRestaurantCart(restaurantId);
  // Opened before it could be built ahead: the sheet comes first
  const isFilled = useIsFilled();

  const handleDecrement = async (itemId: number, qty: number) => {
    if (qty <= 1) await removeItem(itemId);
    else await updateItemQuantity(itemId, qty - 1);
  };

  return (
    <>
      <ScrollView
        className="flex-grow-0 px-3"
        contentContainerStyle={{ paddingVertical: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {isFilled ? (
          cartItems.map((item, idx) => (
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
          ))
        ) : (
          <RowsWaiting count={cartItems.length} />
        )}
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
            onPress={onCheckout}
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
    </>
  );
});

/** Bottom "view cart" bar on the restaurant page + the cart sheet it opens. */
export default function FloatingRestaurantCart({ restaurantId, restaurantName }: FloatingRestaurantCartProps) {
  const insets = useSafeAreaInsets();
  const isTablet = useIsTablet();
  const router = useRouter();
  const numericId = typeof restaurantId === "string" ? Number(restaurantId) : restaurantId;
  const { cartItems, totalItems, totalPrice, isLoading } = useRestaurantCart(numericId);
  const setActiveRestaurant = useCartStore((s) => s.setActiveRestaurant);
  const { name, isOpen, setIsOpen: setSheet } = useOverlayState();
  const barName = `${name}-bar`;
  const setIsOpen = (next: boolean) => {
    if (next || cartItems.length > 0) tellOverlay(barName, !next);
    setSheet(next);
  };
  const isPrepared = useIdleReady(300, cartItems.length > 0);
  const fabRef = useFlyTarget("local-cart-fab");

  useMobileBackHandler(isOpen, () => setIsOpen(false));

  const handleCheckout = () => {
    // At once, while the sheet goes down: checkout has its own placeholders
    setIsOpen(false);
    setActiveRestaurant(String(restaurantId));
    router.push("/checkout");
  };
  const checkout = useRef(handleCheckout);
  checkout.current = handleCheckout;
  const onCheckout = useCallback(() => checkout.current(), []);

  if (isLoading) return null;

  return (
    <>
      {/* Always-mounted landing spot for the fly-to-cart ghost (the bar itself mounts after the first item) */}
      <View
        ref={fabRef}
        collapsable={false}
        pointerEvents="none"
        className="absolute w-10 h-10 opacity-0"
        style={
          isTablet
            ? { right: CORNER + 120, bottom: insets.bottom + CORNER + 16 }
            : { left: 16, bottom: 14 + Math.max(insets.bottom - 8, 0) }
        }
      />
      <CartBar
        name={barName}
        isShown={!isOpen && cartItems.length > 0}
        totalItems={totalItems}
        totalPrice={totalPrice}
        onPress={() => setIsOpen(true)}
      />

      <GreenSheet
        visible={isOpen}
        name={name}
        keepMounted={isPrepared}
        isBlurred
        onClose={() => setIsOpen(false)}
        title={restaurantName || "MY CART"}
        badge={`${cartItems.length} ITEMS`}
        subtitle="CHECKOUT NOW"
      >
        <CartSheetContent restaurantId={numericId} onCheckout={onCheckout} />
      </GreenSheet>
    </>
  );
}
