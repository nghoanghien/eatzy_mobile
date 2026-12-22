import React, { forwardRef, memo, useCallback, useImperativeHandle } from "react";
import { ScrollView, Text, View } from "react-native";
import { CheckCircle2, X, Pressable, useOverlayState } from "@repo/ui";
import { PullToRefresh, AppModal, useIdleReady } from "@repo/app-ui";
import { PromoVoucherCardShimmer } from "@/components/shimmer";
import { useMobileBackHandler } from "@/hooks/useMobileBackHandler";
import { VoucherSections, type VoucherSectionsProps } from "./VoucherSections";

interface PromoSelectionModalProps extends VoucherSectionsProps {
  isLoadingVouchers: boolean;
  onRefresh?: () => Promise<void>;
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
    <AppModal
      visible={isOpen}
      name={name}
      onClose={close}
      keepMounted={isPrepared}
      height="90%"
      className="bg-white"
      isBlurred
    >
      <Vouchers {...props} onClose={close} />
    </AppModal>
  );
}

/** Does not know whether it is open, so that opening and closing leave the cards alone. */
const Vouchers = memo(function Vouchers({
  isLoadingVouchers,
  onRefresh,
  onClose: close,
  ...sections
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
        {isLoadingVouchers ? <PromoVoucherCardShimmer /> : <VoucherSections {...sections} onNavigateAway={close} />}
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
