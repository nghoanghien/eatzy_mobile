import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatVnd } from "@repo/lib";
import type { CreateOrderRequest } from "@repo/types";
import { ChevronRight, ShoppingBag, X, useLoading, useSwipeConfirmation } from "@repo/ui";
import { sileo } from "@/components/DynamicIslandToast";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useRestaurantCart } from "@/features/cart/hooks/useCart";
import {
  AddressCard,
  CheckoutSummary,
  NotesInput,
  OrderSummaryList,
  PromoSummary,
  RestaurantPill,
} from "@/features/checkout/components/CheckoutCards";
import DistanceWarningModal from "@/features/checkout/components/DistanceWarningModal";
import PaymentMethodSelector from "@/features/checkout/components/PaymentMethodSelector";
import PromoSelectionModal from "@/features/checkout/components/PromoSelectionModal";
import { useCheckout } from "@/features/checkout/hooks/useCheckout";
import { useCreateOrder } from "@/features/checkout/hooks/useCreateOrder";
import { useDeliveryDistanceValidator } from "@/features/checkout/hooks/useDeliveryDistanceValidator";
import LocationPickerModal from "@/features/location/components/LocationPickerModal";
import SavedAddressesModal from "@/features/profile/components/modals/SavedAddressesModal";
import { useDeliveryLocationStore } from "@/store/deliveryLocationStore";

type SectionId = "address" | "notes" | "summary" | "method" | "promo" | "payment";

const TABS: { id: SectionId; name: string }[] = [
  { id: "address", name: "Address" },
  { id: "notes", name: "Notes" },
  { id: "summary", name: "Summary" },
  { id: "method", name: "Method" },
  { id: "promo", name: "Promo" },
  { id: "payment", name: "Checkout" },
];

export default function CheckoutPage() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { hide } = useLoading();
  const { confirm } = useSwipeConfirmation();
  const { user } = useAuth();

  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isSavedAddressesModalOpen, setIsSavedAddressesModalOpen] = useState(false);
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    hide();
  }, [hide]);

  const {
    restaurant,
    restaurantId,
    discountVouchers,
    shippingVouchers,
    isLoadingVouchers,
    selectedDiscountVoucherId,
    setSelectedDiscountVoucherId,
    selectedShippingVoucherId,
    setSelectedShippingVoucherId,
    isVoucherEligible,
    paymentMethod,
    setPaymentMethod,
    address,
    setAddress,
    notes,
    setNotes,
    subtotal,
    baseFee,
    shippingDiscount,
    discount,
    totalPayable,
    bestVoucherIds,
    cartItems,
    selectedLocation,
    isLoadingFee,
    distance,
    refresh,
  } = useCheckout();

  const { isOverDistance, maxDistance, showWarning, setShowWarning, handleRestrictedAction } =
    useDeliveryDistanceValidator(distance);

  const { createOrder, isCreating } = useCreateOrder({
    restaurantName: restaurant?.name,
    avatarUrl: restaurant?.avatarUrl,
  });
  const { clearCart } = useRestaurantCart(restaurantId);
  const setSelectedLocation = useDeliveryLocationStore((s) => s.setSelectedLocation);

  // ----- Section tabs: scroll spy + jump -----
  const scrollRef = useRef<ScrollView>(null);
  const sectionY = useRef<Partial<Record<SectionId, number>>>({});
  const [activeSection, setActiveSection] = useState<SectionId>("address");
  const TAB_BAR_OFFSET = 70;

  const registerSection = (id: SectionId) => (y: number) => {
    sectionY.current[id] = y;
  };

  const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const probe = e.nativeEvent.contentOffset.y + TAB_BAR_OFFSET + 40;
    let current: SectionId = "address";
    for (const t of TABS) {
      const y = sectionY.current[t.id];
      if (y !== undefined && y <= probe) current = t.id;
    }
    setActiveSection((prev) => (prev !== current ? current : prev));
  }, []);

  const scrollToSection = (id: SectionId) => {
    const y = sectionY.current[id];
    if (y === undefined) return;
    scrollRef.current?.scrollTo({ y: y - TAB_BAR_OFFSET, animated: true });
  };

  // ----- Place order -----
  const handlePlaceOrder = useCallback(async () => {
    if (!user?.id) return sileo.error({ title: "Lỗi", description: "Vui lòng đăng nhập để đặt hàng" });
    if (!restaurantId) return sileo.error({ title: "Lỗi", description: "Không tìm thấy thông tin nhà hàng" });
    if (!cartItems || cartItems.length === 0) return sileo.error({ title: "Lỗi", description: "Giỏ hàng trống" });
    if (!address || !selectedLocation?.latitude || !selectedLocation?.longitude) {
      return sileo.error({ title: "Lỗi", description: "Vui lòng nhập địa chỉ giao hàng" });
    }

    const orderRequest: CreateOrderRequest = {
      customer: { id: Number(user.id) },
      restaurant: { id: restaurantId },
      deliveryAddress: address,
      deliveryLatitude: selectedLocation.latitude,
      deliveryLongitude: selectedLocation.longitude,
      specialInstructions: notes || undefined,
      deliveryFee: baseFee,
      paymentMethod: paymentMethod === "EATZYPAY" ? "WALLET" : paymentMethod === "CASH" ? "COD" : "VNPAY",
      orderItems: cartItems.map((item) => ({
        dish: { id: item.dish.id },
        quantity: item.quantity,
        orderItemOptions: item.cartItemOptions?.map((opt) => ({ menuOption: { id: opt.menuOption.id } })),
      })),
      vouchers: [
        ...(selectedDiscountVoucherId ? [{ id: selectedDiscountVoucherId }] : []),
        ...(selectedShippingVoucherId ? [{ id: selectedShippingVoucherId }] : []),
      ],
    };

    const result = await createOrder(orderRequest);
    // Clear the restaurant cart once the order exists
    if (result) await clearCart();
  }, [
    user,
    restaurantId,
    cartItems,
    address,
    selectedLocation,
    notes,
    baseFee,
    paymentMethod,
    selectedDiscountVoucherId,
    selectedShippingVoucherId,
    createOrder,
    clearCart,
  ]);

  const handleCompleteOrder = () => {
    if (isOverDistance) {
      handleRestrictedAction();
      return;
    }
    if (isCreating) return;
    confirm({
      title: "Confirm Order",
      description: `Place an order with a total of ${formatVnd(totalPayable)}?`,
      confirmText: "Place Order",
      type: "success",
      onConfirm: async () => {
        await handlePlaceOrder();
      },
    });
  };

  const disabledCta = isCreating || isOverDistance;

  return (
    <View className="flex-1 bg-[#F7F7F7]">
      <ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        stickyHeaderIndices={[1]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await refresh();
              setRefreshing(false);
            }}
            tintColor="#78C841"
            progressViewOffset={insets.top}
          />
        }
      >
        {/* 0: header */}
        <View className="px-3 mb-2" style={{ paddingTop: insets.top + 16 }}>
          <Pressable
            onPress={() => router.back()}
            className="absolute right-2 w-11 h-11 rounded-full bg-white/80 items-center justify-center border border-white/50 z-50 active:scale-90"
            style={{ top: insets.top + 12 }}
          >
            <X size={22} color="#9CA3AF" strokeWidth={2.5} />
          </Pressable>

          <View className="gap-2">
            <View className="flex-row items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-lime-100 self-start">
              <ShoppingBag size={12} color="#4D7C0F" />
              <Text className="text-lime-700 text-[10px] font-bold uppercase tracking-wider">Checkout Process</Text>
            </View>
            <View className="flex-row items-center gap-3 pr-12">
              <Text className="text-3xl font-anton text-[#1A1A1A] uppercase" style={{ lineHeight: 32 }}>Final Step</Text>
              <View className="w-px h-6 bg-gray-200 rounded-full" />
              <View className="flex-1 min-w-0">
                <RestaurantPill name={restaurant?.name} slug={restaurant?.slug} id={restaurantId} />
              </View>
            </View>
          </View>
        </View>

        {/* 1: sticky section tabs */}
        <View className="bg-[#F7F7F7] border-b-2 border-gray-300" style={{ marginTop: 8 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingHorizontal: 16, paddingVertical: 12 }}>
            {TABS.map((t) => (
              <Pressable key={t.id} onPress={() => scrollToSection(t.id)}>
                <Text className={`text-lg font-bold uppercase font-anton ${activeSection === t.id ? "text-[#1A1A1A]" : "text-gray-400"}`} style={{ letterSpacing: -0.2 }}>
                  {t.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* 2: sections */}
        <View className="px-3 mt-4 gap-3">
          <View onLayout={(e) => registerSection("address")(e.nativeEvent.layout.y + 130)}>
            <AddressCard value={address} onPress={() => setIsLocationModalOpen(true)} />
          </View>
          <View onLayout={(e) => registerSection("notes")(e.nativeEvent.layout.y + 130)}>
            <NotesInput value={notes} onChange={setNotes} />
          </View>
          <View onLayout={(e) => registerSection("summary")(e.nativeEvent.layout.y + 130)}>
            <OrderSummaryList />
          </View>
          <View onLayout={(e) => registerSection("promo")(e.nativeEvent.layout.y + 130)}>
            <PromoSummary
              selectedDiscountValue={discount}
              selectedShippingValue={shippingDiscount}
              hasVoucher={!!(selectedDiscountVoucherId || selectedShippingVoucherId)}
              onPress={() => setIsPromoModalOpen(true)}
            />
          </View>
          <View onLayout={(e) => registerSection("method")(e.nativeEvent.layout.y + 130)}>
            <PaymentMethodSelector value={paymentMethod} onChange={setPaymentMethod} />
          </View>
          <View onLayout={(e) => registerSection("payment")(e.nativeEvent.layout.y + 130)}>
            <CheckoutSummary
              subtotal={subtotal}
              baseFee={baseFee}
              discount={discount}
              shippingDiscount={shippingDiscount}
              isLoadingFee={isLoadingFee}
              isOverDistance={isOverDistance}
            />
          </View>
        </View>
      </ScrollView>

      {/* Fixed CTA */}
      <View
        className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4"
        style={{ paddingBottom: insets.bottom + 12, shadowColor: "#000", shadowOpacity: 0.05, shadowRadius: 20, elevation: 12 }}
      >
        <Pressable
          onPress={handleCompleteOrder}
          className={`h-14 rounded-[20px] flex-row items-center justify-center gap-2 active:scale-[0.98] ${disabledCta ? "bg-gray-400" : "bg-primary"}`}
        >
          {isCreating || isLoadingFee ? (
            <>
              <ActivityIndicator color="#fff" />
              <Text className="text-white text-xl font-semibold uppercase font-anton">Processing...</Text>
            </>
          ) : isOverDistance ? (
            <>
              <Text className="text-white text-xl font-semibold uppercase font-anton">Please choose another location</Text>
              <ChevronRight size={20} color="#fff" strokeWidth={3.3} />
            </>
          ) : (
            <>
              <Text className="text-white text-xl font-semibold uppercase font-anton">Complete Order</Text>
              <View className="bg-white/20 px-2 py-0.5 rounded-lg ml-2">
                <Text className="text-white text-sm font-bold">{formatVnd(totalPayable)}</Text>
              </View>
            </>
          )}
        </Pressable>
      </View>

      <LocationPickerModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        onSelectLocation={(loc) => {
          setSelectedLocation(loc);
          setAddress(loc.address);
        }}
        initialLocation={
          selectedLocation ? { latitude: selectedLocation.latitude, longitude: selectedLocation.longitude } : undefined
        }
        initialAddress={address}
        onOpenSaved={() => setIsSavedAddressesModalOpen(true)}
      />

      <SavedAddressesModal
        isOpen={isSavedAddressesModalOpen}
        onClose={() => setIsSavedAddressesModalOpen(false)}
        onSelect={(addr) => {
          const line = addr.address_line || addr.addressLine || "";
          setAddress(line);
          setSelectedLocation({
            latitude: addr.latitude ?? 0,
            longitude: addr.longitude ?? 0,
            address: line,
            placeName: addr.label,
          });
          setIsSavedAddressesModalOpen(false);
          setIsLocationModalOpen(false);
        }}
      />

      <PromoSelectionModal
        isOpen={isPromoModalOpen}
        onClose={() => setIsPromoModalOpen(false)}
        shippingVouchers={shippingVouchers}
        discountVouchers={discountVouchers}
        isVoucherEligible={isVoucherEligible}
        selectedShippingVoucherId={selectedShippingVoucherId}
        setSelectedShippingVoucherId={setSelectedShippingVoucherId}
        selectedDiscountVoucherId={selectedDiscountVoucherId}
        setSelectedDiscountVoucherId={setSelectedDiscountVoucherId}
        bestVoucherIds={bestVoucherIds}
        isLoadingVouchers={isLoadingVouchers}
        currentOrderValue={subtotal}
        restaurant={restaurant}
        onRefresh={refresh}
      />

      <DistanceWarningModal
        isOpen={showWarning}
        onClose={() => setShowWarning(false)}
        maxDistance={maxDistance}
        currentDistance={distance}
        currentAddress={address}
        onSelectLocation={() => {
          setShowWarning(false);
          setIsLocationModalOpen(true);
        }}
      />
    </View>
  );
}
