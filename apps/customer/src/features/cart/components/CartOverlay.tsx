import React, { useMemo, useState } from "react";
import { ActivityIndicator, ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCartStore } from "@repo/store";
import {
  AnimatePresence,
  Check,
  CheckCircle2,
  Compass,
  MotiView,
  Pencil,
  ShoppingBag,
  Trash,
  X,
  useLoading,
  Overlay,
  OverlayBackdrop,
  OverlayPanel,
  Pressable,
} from "@repo/ui";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { CartOverlayShimmer } from "@/components/shimmer";
import { EmptyState } from "@/components/ui/EmptyState";
import { useGoHome } from "@/hooks/useGoHome";
import { useIdleReady } from "@/hooks/useIdleReady";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useCart } from "../hooks/useCart";
import CartItemCard from "./CartItemCard";

/** Full-height cart panel listing one basket per restaurant, with edit / bulk-delete mode. */
function CartOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  useMobileBackHandler(open, onClose);
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const router = useRouter();
  const goHome = useGoHome();
  const { show } = useLoading();
  const { carts, isLoading, totalItems, deleteCart, deleteCarts, isDeleting, deletingCartIds, refresh } = useCart();
  const setActiveRestaurant = useCartStore((s) => s.setActiveRestaurant);

  // Built while the page is idle, so that the first tap opens it at once
  const isPrepared = useIdleReady(2500);

  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  // Open baskets first, closed restaurants sink to the bottom
  const sortedCarts = useMemo(
    () =>
      [...carts].sort((a, b) => {
        const aClosed = !!a.restaurant.status && a.restaurant.status !== "OPEN";
        const bClosed = !!b.restaurant.status && b.restaurant.status !== "OPEN";
        if (aClosed === bClosed) return 0;
        return aClosed ? 1 : -1;
      }),
    [carts],
  );

  const toggleSelection = (cartId: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(cartId)) next.delete(cartId);
      else next.add(cartId);
      return next;
    });
  };

  const handleBulkDelete = () => {
    void deleteCarts(Array.from(selectedIds));
    setSelectedIds(new Set());
    setIsEditMode(false);
  };

  const handleCardPress = (restaurantId: number) => {
    show("Navigating to Checkout...");
    onClose();
    setActiveRestaurant(String(restaurantId));
    setTimeout(() => router.push("/checkout"), 300);
  };

  const toggleEdit = () => {
    setIsEditMode((v) => !v);
    setSelectedIds(new Set());
  };

  return (
    <Overlay visible={open} keepMounted={isPrepared} animationType="panel" onRequestClose={onClose}>
      <View className="flex-1">
        <OverlayBackdrop className="bg-[#0A0A0A]/40" onPress={onClose} />
        <OverlayPanel
          from="right"
          distance={screenWidth}
          damping={28}
          stiffness={220}
          fadeFrom={0.5}
          className="flex-1 bg-[#F8F9FA]"
        >
          {/* Header */}
          <View
            className="flex-row items-center justify-between px-5 pb-5 bg-[#F8F9FA]/95"
            style={{ paddingTop: insets.top + 20 }}
          >
            <View className="gap-1">
              <Text className="text-3xl font-anton font-bold uppercase text-[#1A1A1A]">MY CART</Text>
              <View className="flex-row items-center gap-2 mt-1">
                <View className="px-2 h-7 justify-center bg-[#1A1A1A] rounded-lg">
                  <Text className="text-[10px] font-black font-anton text-white uppercase">{carts.length} BASKETS</Text>
                </View>
                <Text className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
                  • {totalItems} items
                </Text>
              </View>
            </View>
            <View className="flex-row items-center gap-3">
              {carts.length > 0 && (
                <Pressable
                  onPress={toggleEdit}
                  className={`h-10 px-5 rounded-full flex-row items-center gap-2 border-2 active:scale-95 ${
                    isEditMode ? "bg-[#1A1A1A] border-[#1A1A1A]" : "bg-white border-gray-100"
                  }`}
                >
                  {isEditMode ? (
                    <Check size={14} color="#fff" strokeWidth={3} />
                  ) : (
                    <Pencil size={14} color="#1A1A1A" strokeWidth={3} />
                  )}
                  <Text
                    className={`text-[13px] font-anton font-semibold uppercase ${isEditMode ? "text-white" : "text-[#1A1A1A]"}`}
                  >
                    {isEditMode ? "Done" : "Edit"}
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={onClose}
                className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center active:scale-95"
              >
                <X size={20} color="#4B5563" />
              </Pressable>
            </View>
          </View>

          {/* List */}
          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 12, paddingBottom: 140, gap: 8 }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <PullToRefresh
                onRefresh={refresh}
                pullText="Pull to refresh cart"
                releaseText="Release to refresh"
                refreshingText="Updating..."
                inSheet
              />
            }
          >
            {isLoading ? (
              <>
                <CartOverlayShimmer />
                <CartOverlayShimmer />
                <CartOverlayShimmer />
              </>
            ) : carts.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="Your basket is empty"
                description="Looks like you haven't added anything to your cart yet."
                buttonText="Start Ordering"
                buttonIcon={Compass}
                onButtonPress={() => {
                  onClose();
                  setTimeout(() => goHome({ recommend: "true" }), 300);
                }}
                className="py-12"
              />
            ) : (
              <AnimatePresence>
                {sortedCarts.map((cart) => (
                  <CartItemCard
                    key={cart.id}
                    cart={cart}
                    isEditMode={isEditMode}
                    isSelected={selectedIds.has(cart.id)}
                    onToggleSelection={toggleSelection}
                    onCardPress={handleCardPress}
                    onDeleteSingle={(id) => void deleteCart(id)}
                    isDeleting={deletingCartIds.includes(cart.id) || (isDeleting && selectedIds.has(cart.id))}
                  />
                ))}
                {sortedCarts.length >= 4 && (
                  <View className="py-8 flex-row items-center justify-center gap-4 opacity-30 mt-4">
                    <View className="h-px bg-gray-400 w-16" />
                    <View className="items-center gap-1.5">
                      <CheckCircle2 size={14} color="#9CA3AF" />
                      <Text className="text-[12px] font-bold text-gray-400 uppercase font-anton tracking-wider">
                        End of list
                      </Text>
                    </View>
                    <View className="h-px bg-gray-400 w-16" />
                  </View>
                )}
              </AnimatePresence>
            )}
          </ScrollView>

          {/* Bulk delete */}
          <AnimatePresence>
            {isEditMode && selectedIds.size > 0 && (
              <MotiView
                key="bulk-delete"
                from={{ translateY: 120, opacity: 0 }}
                animate={{ translateY: 0, opacity: 1 }}
                exit={{ translateY: 120, opacity: 0 }}
                className="absolute left-3 right-3"
                style={{ bottom: insets.bottom + 12 }}
              >
                <Pressable
                  onPress={handleBulkDelete}
                  disabled={isDeleting}
                  className="h-[72px] bg-red-500 rounded-[32px] flex-row items-center gap-4 px-8 active:scale-[0.97]"
                  style={{ opacity: isDeleting ? 0.7 : 1 }}
                >
                  <View className="w-10 h-10 rounded-2xl bg-white/20 items-center justify-center">
                    {isDeleting ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Trash size={20} color="#fff" strokeWidth={2.5} />
                    )}
                  </View>
                  <Text className="text-base font-bold tracking-tight text-white">
                    {isDeleting ? "Processing..." : `Delete (${selectedIds.size}) selected baskets`}
                  </Text>
                </Pressable>
              </MotiView>
            )}
          </AnimatePresence>
        </OverlayPanel>
      </View>
    </Overlay>
  );
}

/** The shell renders on every page change; without `memo` this would be built again each time. */
export default React.memo(CartOverlay);
