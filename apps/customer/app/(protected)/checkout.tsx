import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatVnd } from "@repo/lib";
import type { CreateOrderRequest } from "@repo/types";
import { ArrowLeft, ChevronRight, useLoading, useSwipeConfirmation, Pressable } from "@repo/ui";
import { CheckoutShimmer } from "@/components/shimmer";
import { BackdropSource, PullToRefresh, sileo, useIsTablet, usePageWidth } from "@repo/app-ui";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useRestaurantCart } from "@/features/cart/hooks/useCart";
import {
  AddressCard,
  CheckoutSummary,
  NotesInput,
  OrderSummaryList,
  PromoSummary,
  RestaurantLink,
} from "@/features/checkout/components/CheckoutCards";
import { CheckoutSidebar } from "@/features/checkout/components/CheckoutSidebar";
import DistanceWarningModal from "@/features/checkout/components/DistanceWarningModal";
import PaymentMethodSelector from "@/features/checkout/components/PaymentMethodSelector";
import { PromoPanel } from "@/features/checkout/components/PromoPanel";
import PromoSelectionModal, { type PromoSelectionHandle } from "@/features/checkout/components/PromoSelectionModal";
import { useCheckout } from "@/features/checkout/hooks/useCheckout";
import { useCreateOrder } from "@/features/checkout/hooks/useCreateOrder";
import { useDeliveryDistanceValidator } from "@/features/checkout/hooks/useDeliveryDistanceValidator";
import { PageDeliveryPicker, type DeliveryPickerHandle } from "@/features/location/components/DeliveryPicker";
import type { PickedLocation } from "@/features/location/components/LocationPickerModal";
import { useDeliveryLocationStore } from "@/store/deliveryLocationStore";
import { useGoBack } from "@/hooks/useGoBack";
import { useScreenStages } from "@/hooks/useScreenStages";

type SectionId = "address" | "notes" | "summary" | "method" | "promo" | "payment";

/** Height of the sticky tab bar. */
const TAB_BAR_HEIGHT = 58;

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
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const { hide } = useLoading();
  const { confirm } = useSwipeConfirmation();
  const { user } = useAuth();

  // What is on the screen first, then the rest of the cards and the sheets that open from them
  const stage = useScreenStages(2);
  const locationSheet = useRef<DeliveryPickerHandle>(null);
  const promoSheet = useRef<PromoSelectionHandle>(null);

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

  const selectLocation = useCallback(
    (location: PickedLocation) => {
      setSelectedLocation(location);
      setAddress(location.address);
    },
    [setSelectedLocation, setAddress],
  );

  // ----- Section tabs: scroll spy + jump -----
  const scrollRef = useRef<ScrollView>(null);
  const sectionY = useRef<Partial<Record<SectionId, number>>>({});
  const [activeSection, setActiveSection] = useState<SectionId>("address");
  const listY = useRef(0);
  // Set by tapping a tab: that tab stays selected until the scroll it started is over
  const isJumping = useRef(false);

  const registerSection = (id: SectionId) => (e: LayoutChangeEvent) => {
    sectionY.current[id] = e.nativeEvent.layout.y;
  };

  // Keep the selected tab on screen
  const tabsRef = useRef<ScrollView>(null);
  const tabX = useRef<Partial<Record<SectionId, number>>>({});
  useEffect(() => {
    tabsRef.current?.scrollTo({ x: Math.max(0, (tabX.current[activeSection] ?? 0) - 120), animated: true });
  }, [activeSection]);

  const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isJumping.current) return;
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    const isAtEnd = contentOffset.y > 0 && contentOffset.y + layoutMeasurement.height >= contentSize.height - 4;
    const probe = contentOffset.y + TAB_BAR_HEIGHT + 60 - listY.current;
    let current: SectionId = isAtEnd ? "payment" : "address";
    let currentY = isAtEnd ? Infinity : -1;
    for (const t of TABS) {
      const y = sectionY.current[t.id];
      if (y !== undefined && y <= probe && y > currentY) {
        current = t.id;
        currentY = y;
      }
    }
    setActiveSection((prev) => (prev !== current ? current : prev));
  }, []);

  const scrollToSection = (id: SectionId) => {
    const y = sectionY.current[id];
    if (y === undefined) return;
    isJumping.current = true;
    setActiveSection(id);
    scrollRef.current?.scrollTo({ y: listY.current + y - TAB_BAR_HEIGHT - 16, animated: true });
  };
  const endJump = () => {
    isJumping.current = false;
  };

  // ----- Place order -----
  const handlePlaceOrder = useCallback(async () => {
    if (!user?.id)
      return sileo.error({ title: "Something went wrong", description: "Please log in to place an order" });
    if (!restaurantId) return sileo.error({ title: "Something went wrong", description: "The store was not found" });
    if (!cartItems || cartItems.length === 0)
      return sileo.error({ title: "Something went wrong", description: "Your cart is empty" });
    if (!address || !selectedLocation?.latitude || !selectedLocation?.longitude) {
      return sileo.error({ title: "Something went wrong", description: "Please enter a delivery address" });
    }

    const orderRequest: CreateOrderRequest = {
      customer: { id: Number(user.id) },
      restaurant: { id: restaurantId },
      deliveryAddress: address,
      deliveryLatitude: selectedLocation.latitude,
      deliveryLongitude: selectedLocation.longitude,
      specialInstructions: notes || undefined,
      deliveryFee: baseFee,
      paymentMethod: paymentMethod === "EATZYPAY" ? "WALLET" : paymentMethod === "CASH" ? "COD" : paymentMethod,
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

    try {
      const order = await createOrder(orderRequest);
      // Clear the restaurant cart once the order exists
      if (order.orderStatus !== "REJECTED") await clearCart();
    } catch {
      // Said by the hooks; the cart stays, to try again
    }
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
      description:
        paymentMethod === "SEPAY"
          ? `Next you get the QR code. ${restaurant?.name ?? "The store"} gets your order once it is paid.`
          : restaurant?.name
            ? `Your order goes straight to ${restaurant.name}.`
            : "Your order goes out right away.",
      amount: formatVnd(totalPayable),
      confirmText: "Slide to place order",
      type: "success",
      onConfirm: async () => {
        await handlePlaceOrder();
      },
    });
  };

  const disabledCta = isCreating || isOverDistance;

  const isTablet = useIsTablet();
  const isBroad = usePageWidth() >= 1000;
  const order =
    stage < 1 ? (
      <CheckoutShimmer />
    ) : (
      <>
        <View onLayout={registerSection("address")}>
          <AddressCard value={address} onPress={() => locationSheet.current?.open()} />
        </View>
        <View onLayout={registerSection("notes")}>
          <NotesInput value={notes} onChange={setNotes} />
        </View>
        <View onLayout={registerSection("summary")}>
          <OrderSummaryList />
        </View>
      </>
    );
  const vouchers = {
    shippingVouchers,
    discountVouchers,
    isVoucherEligible,
    selectedShippingVoucherId,
    setSelectedShippingVoucherId,
    selectedDiscountVoucherId,
    setSelectedDiscountVoucherId,
    bestVoucherIds,
    isLoadingVouchers,
    currentOrderValue: subtotal,
    restaurant,
  };
  const showVouchers = useCallback(() => promoSheet.current?.open(), []);
  const promo = isTablet ? (
    <PromoPanel {...vouchers} onShowAll={showVouchers} />
  ) : (
    <PromoSummary
      selectedDiscountValue={discount}
      selectedShippingValue={shippingDiscount}
      hasVoucher={!!(selectedDiscountVoucherId || selectedShippingVoucherId)}
      onPress={showVouchers}
    />
  );
  const method = (
    <View className="mt-1" onLayout={registerSection("method")}>
      <PaymentMethodSelector value={paymentMethod} onChange={setPaymentMethod} />
    </View>
  );
  const summary = (
    <CheckoutSummary
      subtotal={subtotal}
      baseFee={baseFee}
      discount={discount}
      shippingDiscount={shippingDiscount}
      isLoadingFee={isLoadingFee}
      isOverDistance={isOverDistance}
      isTall={isTablet && isBroad}
    />
  );
  const phonePayment = (
    <>
      <View onLayout={registerSection("promo")}>{promo}</View>
      {method}
      <View className="mt-1" onLayout={registerSection("payment")}>
        {summary}
      </View>
    </>
  );
  // The offers beside what there is to pay, where there is room for both
  const widePayment = (
    <>
      {method}
      <View
        className={isBroad ? "mt-1 flex-row gap-3" : "mt-1 gap-3"}
        onLayout={(e) => {
          registerSection("promo")(e);
          registerSection("payment")(e);
        }}
      >
        <View style={isBroad ? { flex: 1.5 } : undefined}>{promo}</View>
        <View className={isBroad ? "flex-1" : ""}>{summary}</View>
      </View>
    </>
  );

  const completeButton = (
    <Pressable
      onPress={handleCompleteOrder}
      className={`${isTablet ? "h-16 rounded-[24px]" : "h-14 rounded-[20px]"} w-full flex-row items-center justify-center gap-2 active:scale-[0.98] ${disabledCta ? "bg-gray-400" : "bg-primary"}`}
      style={
        disabledCta
          ? undefined
          : {
              boxShadow: "0 10px 15px -3px rgba(132,204,22,0.3), 0 4px 6px -4px rgba(132,204,22,0.3)",
            }
      }
    >
      {isCreating || isLoadingFee ? (
        <>
          <ActivityIndicator color="#fff" />
          <Text className="text-white text-xl font-semibold uppercase font-anton">Processing...</Text>
        </>
      ) : isOverDistance ? (
        <>
          <Text numberOfLines={1} className="shrink text-white text-xl font-semibold uppercase font-anton">
            {isTablet ? "Too far away" : "Please choose another location"}
          </Text>
          <ChevronRight size={20} color="#fff" strokeWidth={3.3} />
        </>
      ) : (
        <>
          <Text className="text-white text-xl font-semibold uppercase font-anton">Complete Order</Text>
          <View className="bg-white/20 px-2 py-0.5 rounded-lg ml-2">
            <Text className="text-white text-sm font-bold uppercase">{formatVnd(totalPayable)}</Text>
          </View>
        </>
      )}
    </Pressable>
  );

  const page = (
    <ScrollView
      className="flex-1"
      ref={scrollRef}
      onScroll={handleScroll}
      onScrollBeginDrag={endJump}
      onMomentumScrollEnd={endJump}
      scrollEventThrottle={16}
      stickyHeaderIndices={[1]}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: (isTablet ? 32 : 120) + insets.bottom }}
      refreshControl={
        <PullToRefresh
          onRefresh={refresh}
          pullText="Pull to update the checkout"
          releaseText="Release to update"
          refreshingText="Updating..."
        />
      }
    >
      {/* 0: header */}
      <View className="flex-row items-center gap-4 pt-3 px-3 pb-3">
        <Pressable
          onPress={goBack}
          accessibilityLabel="Back"
          className="w-10 h-10 rounded-full bg-white border border-gray-100 items-center justify-center active:scale-90"
        >
          <ArrowLeft size={20} color="#374151" />
        </Pressable>
        <View className="flex-1">
          <Text
            className="font-anton font-bold text-[#1A1A1A] uppercase tracking-tight"
            style={isTablet ? { fontSize: 28, lineHeight: 38 } : { fontSize: 24, lineHeight: 24 }}
          >
            Checkout
          </Text>
          <RestaurantLink name={restaurant?.name} slug={restaurant?.slug} id={restaurantId} />
        </View>
      </View>

      {/* 1: sticky section tabs */}
      <View className="px-3 bg-[#F7F7F7]">
        <View className="border-b-2 border-gray-300">
          <ScrollView
            ref={tabsRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: isTablet ? 26 : 16, paddingHorizontal: 16, paddingVertical: 12 }}
          >
            {TABS.map((t) => (
              <Pressable
                key={t.id}
                sound="tap"
                onPress={() => scrollToSection(t.id)}
                onLayout={(e) => {
                  tabX.current[t.id] = e.nativeEvent.layout.x;
                }}
                className="pb-1"
              >
                <Text
                  className={`${isTablet ? "text-[22px]" : "text-lg"} font-bold uppercase font-anton ${activeSection === t.id ? "text-[#1A1A1A]" : "text-gray-400"}`}
                  style={{ letterSpacing: -0.18, paddingRight: 1 }}
                >
                  {t.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* 2: sections */}
      <View
        className="mt-4 px-3 gap-3"
        onLayout={(e) => {
          listY.current = e.nativeEvent.layout.y;
        }}
      >
        {order}
        {stage > 1 ? (isTablet ? widePayment : phonePayment) : null}
      </View>
    </ScrollView>
  );

  return (
    <View className="flex-1">
      <BackdropSource>
        {/* Android would otherwise hand what is in it to the source itself, which cannot lay it out */}
        <View collapsable={false} className="flex-1 bg-[#F7F7F7]" style={{ paddingTop: insets.top }}>
          <StatusBar style="dark" animated />
          {isTablet ? (
            <View className="flex-1 flex-row gap-3 pl-3 pr-6">
              <View style={{ flex: isBroad ? 1.46 : 1.12 }}>{page}</View>
              <View className="flex-1">
                <CheckoutSidebar
                  restaurant={restaurant}
                  address={address}
                  destination={
                    selectedLocation?.latitude && selectedLocation?.longitude
                      ? { lat: selectedLocation.latitude, lng: selectedLocation.longitude }
                      : undefined
                  }
                  isMapShown={stage > 1}
                  onPickLocation={() => locationSheet.current?.open()}
                >
                  {completeButton}
                </CheckoutSidebar>
              </View>
            </View>
          ) : (
            <>
              {page}
              {/* Fixed CTA */}
              <View
                className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4"
                style={{ paddingBottom: insets.bottom + 12, boxShadow: "0 -4px 20px rgba(0,0,0,0.05)" }}
              >
                {completeButton}
              </View>
            </>
          )}
        </View>
      </BackdropSource>

      {stage > 1 && (
        <>
          <PageDeliveryPicker
            ref={locationSheet}
            location={selectedLocation}
            address={address}
            onSelect={selectLocation}
          />

          <PromoSelectionModal ref={promoSheet} {...vouchers} onRefresh={refresh} />

          <DistanceWarningModal
            isOpen={showWarning}
            onClose={() => setShowWarning(false)}
            maxDistance={maxDistance}
            currentDistance={distance}
            currentAddress={address}
            onSelectLocation={() => {
              setShowWarning(false);
              locationSheet.current?.open();
            }}
          />
        </>
      )}
    </View>
  );
}
