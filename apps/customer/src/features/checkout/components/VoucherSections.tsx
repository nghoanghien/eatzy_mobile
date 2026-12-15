import React from "react";
import { Text, View } from "react-native";
import type { Voucher } from "@repo/types";
import { Tag, Truck } from "@repo/ui";
import { useVoucherChoice } from "../hooks/useVoucherChoice";
import PromoVoucherCard from "./PromoVoucherCard";

export interface VoucherSectionsProps {
  shippingVouchers: Voucher[];
  discountVouchers: Voucher[];
  isVoucherEligible: (v: Voucher) => boolean;
  selectedShippingVoucherId: number | null;
  setSelectedShippingVoucherId: (id: number | null) => void;
  selectedDiscountVoucherId: number | null;
  setSelectedDiscountVoucherId: (id: number | null) => void;
  bestVoucherIds: { discount: number | null; shipping: number | null };
  currentOrderValue: number;
  restaurant?: { slug?: string | null } | null;
}

/** Shipping and discount vouchers: one of each can be applied. */
export function VoucherSections({
  shippingVouchers,
  discountVouchers,
  isVoucherEligible,
  selectedShippingVoucherId,
  setSelectedShippingVoucherId,
  selectedDiscountVoucherId,
  setSelectedDiscountVoucherId,
  bestVoucherIds,
  currentOrderValue,
  restaurant,
  onNavigateAway,
}: VoucherSectionsProps & { onNavigateAway?: () => void }) {
  return (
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
          onNavigateAway={onNavigateAway}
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
        onNavigateAway={onNavigateAway}
        emptyText="No vouchers available"
      />
    </>
  );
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
  onNavigateAway?: () => void;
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
