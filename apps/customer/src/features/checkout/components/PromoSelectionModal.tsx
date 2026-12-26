import React, { forwardRef, memo, useCallback, useImperativeHandle } from "react";
import { ScrollView, Text, View } from "react-native";
import type { Voucher } from "@repo/types";
import { CheckCircle2, Tag, Truck, X, Pressable, useOverlayState } from "@repo/ui";
import { PullToRefresh } from "@/components/ui/PullToRefresh";
import { PromoVoucherCardShimmer } from "@/components/shimmer";
import { AppModal } from "@/components/ui/AppModal";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { useIdleReady } from "@/hooks/useIdleReady";
import { useVoucherChoice } from "../hooks/useVoucherChoice";
import PromoVoucherCard from "./PromoVoucherCard";

interface PromoSelectionModalProps {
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
  const isSelectedValid = vouchers.some((v) => v.id === selectedId && isEligible(v));
  const { chosenOf, toggle } = useVoucherChoice(isSelectedValid ? selectedId : null, onSelect);
  // Best match first
  const sorted = [...vouchers].sort((a, b) => (a.id === bestId ? -1 : b.id === bestId ? 1 : 0));
  return (
    <View className="gap-5">
      <View className="flex-row items-center gap-3 px-1">
        {icon}
        <Text className="text-[15px] font-bold text-[#1A1A1A]">{title}</Text>
      </View>
      <View>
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
                chosen={chosenOf(v.id)}
                onSelect={toggle}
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

export interface PromoSelectionHandle {
  open: () => void;
}

/** Voucher picker sheet: shipping + discount vouchers, one of each can be applied. */
function PromoSelectionModal(props: PromoSelectionModalProps, ref: React.Ref<PromoSelectionHandle>) {
  // Its own business: the checkout page takes long to render, and does not change by opening the sheet
  const { name, isOpen, setIsOpen } = useOverlayState();
  const close = useCallback(() => setIsOpen(false), [setIsOpen]);
  useImperativeHandle(ref, () => ({ open: () => setIsOpen(true) }));
  useMobileBackHandler(isOpen, close);
  // Ready before it is asked for: building all the cards took longer than the slide itself
  const isPrepared = useIdleReady(1200, !props.isLoadingVouchers);

  return (
    <AppModal visible={isOpen} name={name} onClose={close} keepMounted={isPrepared} height="90%" className="bg-white">
      <Vouchers {...props} onClose={close} />
    </AppModal>
  );
}

/** Does not know whether it is open, so that opening and closing leave the cards alone. */
const Vouchers = memo(function Vouchers({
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
  onClose: close,
}: PromoSelectionModalProps & { onClose: () => void }) {
  return (
    <>
      <View className="flex-row items-center justify-between p-6 border-b border-gray-100 bg-white">
        <View>
          <Text className="text-2xl leading-6 font-bold font-anton text-[#1A1A1A] uppercase">VOUCHER SYSTEM</Text>
          <Text className="text-gray-500 text-[10px] font-bold uppercase mt-2">Select Offers</Text>
        </View>
        <Pressable onPress={close} className="p-4 bg-gray-100 rounded-full active:bg-gray-200">
          <X size={20} color="#374151" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, gap: 40, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <PullToRefresh
              onRefresh={onRefresh}
              pullText="Pull to update vouchers"
              releaseText="Release to refresh"
              refreshingText="Finding offers..."
              inSheet
            />
          ) : undefined
        }
      >
        {isLoadingVouchers ? (
          <PromoVoucherCardShimmer />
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
                onNavigateAway={close}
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
              onNavigateAway={close}
              emptyText="No vouchers available"
            />
          </>
        )}
      </ScrollView>

      <View className="p-3 bg-gray-50/30">
        <Pressable
          onPress={close}
          className="flex-row items-center justify-center gap-2 h-14 rounded-[20px] bg-[#1A1A1A] active:scale-[0.98]"
          style={{ boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)" }}
        >
          <CheckCircle2 size={20} color="#fff" />
          <Text className="text-white font-bold text-lg">Done</Text>
        </Pressable>
      </View>
    </>
  );
});

export default forwardRef(PromoSelectionModal);
