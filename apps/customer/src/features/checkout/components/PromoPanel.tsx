import React, { memo, useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
import { ChevronDown, ChevronRight, ChevronUp, Pressable, Tag, type LucideIcon } from "@repo/ui";
import { PromoVoucherCardShimmer } from "@/components/shimmer";
import { VoucherSections, type VoucherSectionsProps } from "./VoucherSections";

const MAX_HEIGHT = 500;
const STEP = 220;

interface PromoPanelProps extends VoucherSectionsProps {
  isLoadingVouchers: boolean;
  /** Opens the sheet with all of them. */
  onShowAll: () => void;
}

/** On the checkout page of a tablet: the vouchers themselves, to choose from right there. */
export const PromoPanel = memo(function PromoPanel({ isLoadingVouchers, onShowAll, ...sections }: PromoPanelProps) {
  const list = useRef<ScrollView>(null);
  const y = useRef(0);
  const height = useRef(0);
  const contentHeight = useRef(0);
  const [canGo, setCanGo] = useState({ up: false, down: false });

  const update = () => {
    const next = { up: y.current > 8, down: y.current + height.current < contentHeight.current - 8 };
    setCanGo((last) => (last.up === next.up && last.down === next.down ? last : next));
  };
  const go = (by: number) => list.current?.scrollTo({ y: Math.max(0, y.current + by), animated: true });

  return (
    <View
      className="overflow-hidden rounded-[28px] border border-gray-100/50 bg-white"
      style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.03)" }}
    >
      <Pressable
        onPress={onShowAll}
        accessibilityLabel="All vouchers"
        className="flex-row items-center justify-between border-b border-gray-50 bg-gray-50/30 px-6 py-5 active:opacity-70"
      >
        <View className="flex-row items-center gap-2">
          <Tag size={20} color="#9CA3AF" />
          <Text className="text-base font-bold text-[#1A1A1A]">Promo & Vouchers</Text>
        </View>
        <View className="flex-row items-center gap-1">
          <Text className="text-[12px] font-bold text-lime-600">View all</Text>
          <ChevronRight size={16} color="#65A30D" strokeWidth={3} />
        </View>
      </Pressable>
      <View>
        <ScrollView
          ref={list}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: MAX_HEIGHT }}
          contentContainerStyle={{ padding: 16, paddingTop: 20, gap: 24 }}
          scrollEventThrottle={32}
          onScroll={(e) => {
            y.current = e.nativeEvent.contentOffset.y;
            update();
          }}
          onLayout={(e) => {
            height.current = e.nativeEvent.layout.height;
            update();
          }}
          onContentSizeChange={(_, h) => {
            contentHeight.current = h;
            update();
          }}
        >
          {isLoadingVouchers ? <PromoVoucherCardShimmer /> : <VoucherSections {...sections} />}
        </ScrollView>
        {canGo.up ? <Arrow icon={ChevronUp} label="Scroll up" className="top-2" onPress={() => go(-STEP)} /> : null}
        {canGo.down ? (
          <Arrow icon={ChevronDown} label="Scroll down" className="bottom-2" onPress={() => go(STEP)} />
        ) : null}
      </View>
    </View>
  );
});

interface ArrowProps {
  icon: LucideIcon;
  label: string;
  className: string;
  onPress: () => void;
}

function Arrow({ icon: Icon, label, className, onPress }: ArrowProps) {
  return (
    <Pressable
      onPress={onPress}
      sound="tap"
      accessibilityLabel={label}
      className={`absolute z-20 h-9 w-9 items-center justify-center self-center rounded-full border border-gray-100 bg-white active:scale-90 ${className}`}
      style={{ boxShadow: "0 4px 12px rgba(0,0,0,0.12)" }}
    >
      <Icon size={18} color="#4B5563" strokeWidth={2.6} />
    </Pressable>
  );
}
