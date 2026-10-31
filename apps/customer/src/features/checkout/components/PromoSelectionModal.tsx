import React, { useState } from "react";
import { Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import type { Voucher } from "@repo/types";
import { CheckCircle2, Tag, Truck, X } from "@repo/ui";
import { AppModal } from "@/components/ui/AppModal";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import PromoVoucherCard from "./PromoVoucherCard";

interface PromoSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  shippingVouchers: Voucher[];
  discountVouchers: Voucher[];
  isVoucherEligible: (v: Voucher) => boolean;
  selectedShippingVoucherId: number | null;
  setSelectedShippingVoucherId: (id: number | null) => void;
  selectedDiscountVoucherId: number | null;
  setSelectedDiscountVoucherId: (id: number | null) => void;
  bestVoucherIds: { discount: number | null; shipping: number | null };
  isLoadingVouchers: boolean;
  currentOrderValue: number;
  restaurant?: { slug?: string | null } | null;
  onRefresh?: () => Promise<void>;
}

function Section({
  icon,
  title,
  vouchers,
  bestId,
  selectedId,
  onSelect,
  isEligible,
  currentOrderValue,
  restaurantSlug,
  onNavigateAway,
  emptyText,
}: {
  icon: React.ReactNode;
  title: string;
  vouchers: Voucher[];
  bestId: number | null;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  isEligible: (v: Voucher) => boolean;
  currentOrderValue: number;
  restaurantSlug?: string | null;
  onNavigateAway: () => void;
  emptyText?: string;
}) {
  // Best match first
  const sorted = [...vouchers].sort((a, b) => (a.id === bestId ? -1 : b.id === bestId ? 1 : 0));
  return (
    <View className="gap-5">
      <View className="flex-row items-center gap-3 px-1">
        {icon}
        <Text className="text-[15px] font-bold text-[#1A1A1A]">{title}</Text>
      </View>
      <View className="gap-1">
        {sorted.length === 0 && emptyText ? (
          <View className="py-12 items-center bg-gray-50/50 rounded-[32px] border border-dashed border-gray-200">
            <Text className="text-[10px] font-bold uppercase tracking-widest text-gray-300">{emptyText}</Text>
          </View>
        ) : (
          sorted.map((v) => {
            const eligible = isEligible(v);
            return (
              <PromoVoucherCard
                key={v.id}
                voucher={v}
                selected={selectedId === v.id}
                onSelect={() => onSelect(selectedId === v.id ? null : v.id)}
                disabled={!eligible}
                reason={!eligible ? "Order not eligible yet" : undefined}
                isBest={bestId === v.id}
                currentOrderValue={currentOrderValue}
                restaurantSlug={restaurantSlug}
                onNavigateAway={onNavigateAway}
              />
            );
          })
        )}
      </View>
    </View>
  );
}

/** Voucher picker sheet: shipping + discount vouchers, one of each can be applied. */
export default function PromoSelectionModal({
  isOpen,
  onClose,
  shippingVouchers,
  discountVouchers,
  isVoucherEligible,
  selectedShippingVoucherId,
  setSelectedShippingVoucherId,
  selectedDiscountVoucherId,
  setSelectedDiscountVoucherId,
  bestVoucherIds,
  isLoadingVouchers,
  currentOrderValue,
  restaurant,
  onRefresh,
}: PromoSelectionModalProps) {
  useMobileBackHandler(isOpen, onClose);
  const [refreshing, setRefreshing] = useState(false);

  return (
    <AppModal visible={isOpen} onClose={onClose} height="90%" className="bg-white">
      <View className="flex-row items-center justify-between p-6 border-b border-gray-100 bg-white">
        <View>
          <Text className="text-2xl leading-6 font-bold font-anton text-[#1A1A1A] uppercase">VOUCHER SYSTEM</Text>
          <Text className="text-gray-500 text-[10px] font-bold uppercase mt-2">Select Offers</Text>
        </View>
        <Pressable onPress={onClose} className="p-4 bg-gray-100 rounded-full active:bg-gray-200">
          <X size={20} color="#374151" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, gap: 40, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await onRefresh();
                setRefreshing(false);
              }}
              tintColor="#78C841"
            />
          ) : undefined
        }
      >
        {isLoadingVouchers ? (
          [0, 1, 2].map((i) => <View key={i} className="h-28 rounded-[28px] bg-gray-200/60" />)
        ) : (
          <>
            {shippingVouchers.length > 0 && (
              <Section
                icon={
                  <View className="w-10 h-10 rounded-[18px] bg-blue-50 items-center justify-center border border-lime-100">
                    <Truck size={20} color="#2563EB" strokeWidth={2.5} />
                  </View>
                }
                title="Shipping Vouchers"
                vouchers={shippingVouchers}
                bestId={bestVoucherIds.shipping}
                selectedId={selectedShippingVoucherId}
                onSelect={setSelectedShippingVoucherId}
                isEligible={isVoucherEligible}
                currentOrderValue={currentOrderValue}
                restaurantSlug={restaurant?.slug}
                onNavigateAway={onClose}
              />
            )}
            <Section
              icon={
                <View className="w-10 h-10 rounded-[18px] bg-lime-50 items-center justify-center border border-lime-100">
                  <Tag size={20} color="#65A30D" strokeWidth={2.5} />
                </View>
              }
              title="Discount Vouchers"
              vouchers={discountVouchers}
              bestId={bestVoucherIds.discount}
              selectedId={selectedDiscountVoucherId}
              onSelect={setSelectedDiscountVoucherId}
              isEligible={isVoucherEligible}
              currentOrderValue={currentOrderValue}
              restaurantSlug={restaurant?.slug}
              onNavigateAway={onClose}
              emptyText="No vouchers available"
            />
          </>
        )}
      </ScrollView>

      <View className="p-3 bg-gray-50/30">
        <Pressable onPress={onClose} className="flex-row items-center justify-center gap-2 h-14 rounded-[20px] bg-[#1A1A1A] active:scale-[0.98]" style={{ boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)" }}>
          <CheckCircle2 size={20} color="#fff" />
          <Text className="text-white font-bold text-lg">Done</Text>
        </Pressable>
      </View>
    </AppModal>
  );
}
