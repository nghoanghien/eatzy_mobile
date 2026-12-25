import React from "react";
import { View, useWindowDimensions } from "react-native";
import { Scrim } from "@/components/ui/Scrim";
import { ShimmerBox, ShimmerEnter, SweepLight } from "./ShimmerBox";

const times = (count: number) => Array.from({ length: count }, (_, i) => i);
const SHADOW_SM = { boxShadow: "0 1px 2px rgba(0,0,0,0.05)" };

/** Favourites: two columns of photo cards. */
export function RestaurantCardShimmer({ count = 6 }: { count?: number }) {
  const { width } = useWindowDimensions();
  return (
    <View className="flex-row flex-wrap gap-2">
      {times(count).map((i) => (
        <ShimmerEnter key={i} index={i} style={{ width: (width - 24 - 8) / 2 }}>
          <View className="rounded-[32px] overflow-hidden bg-gray-100" style={[SHADOW_SM, { aspectRatio: 4 / 5 }]}>
            <ShimmerBox className="absolute inset-0" />
            <View className="flex-1 p-4 justify-between">
              <View className="flex-row justify-between items-start">
                <ShimmerBox tone="white40" className="h-7 w-12 rounded-[16px]" />
                <ShimmerBox tone="black20" className="w-8 h-8 rounded-2xl" />
              </View>
              <View className="gap-3">
                <View className="gap-2">
                  <ShimmerBox tone="white30" className="h-6 w-3/4 rounded-lg" />
                  <ShimmerBox tone="white10" className="h-3 w-1/2 rounded-md" />
                </View>
                <View className="h-px bg-white/10 w-full" />
                <ShimmerBox tone="white10" className="h-4 w-32 rounded-md" />
              </View>
            </View>
            <View pointerEvents="none" className="absolute inset-x-0 bottom-0 h-2/3">
              <Scrim to="t" from="rgba(0,0,0,0.6)" end="rgba(0,0,0,0)" />
            </View>
          </View>
        </ShimmerEnter>
      ))}
    </View>
  );
}

/** Orders history. */
export function OrderHistoryCardShimmer({ count = 6 }: { count?: number }) {
  return (
    <View className="gap-2.5">
      {times(count).map((i) => (
        <ShimmerEnter key={i} index={i}>
          <View
            className="h-[160px] flex-row rounded-[36px] overflow-hidden bg-white border border-gray-100"
            style={SHADOW_SM}
          >
            <ShimmerBox className="w-40 h-full">
              <View className="absolute top-3 left-3 h-7 w-20 bg-white/40 rounded-full flex-row items-center px-1">
                <View className="w-5 h-5 rounded-full bg-white/20 mr-1.5" />
                <View className="h-2 w-10 bg-white/20 rounded-full" />
              </View>
              <View className="absolute bottom-3 right-3 h-5 w-16 bg-black/10 rounded-lg" />
            </ShimmerBox>
            <View className="flex-1 p-4 justify-between">
              <View>
                <ShimmerBox
                  tone="black20"
                  className="absolute top-0 right-0 h-6 w-14 rounded-lg border border-white/10"
                />
              </View>
              <View className="gap-2">
                <View className="gap-1">
                  <View className="h-2 w-16 bg-gray-100 rounded-full" />
                  <ShimmerBox className="h-6 w-3/4 rounded-lg" />
                </View>
                <View className="h-4 w-1/2 bg-gray-100 rounded-md" />
                <View className="h-3 w-4/5 bg-gray-50 rounded-md" />
                <View className="h-2.5 w-full bg-gray-50 rounded-full" />
              </View>
            </View>
          </View>
        </ShimmerEnter>
      ))}
    </View>
  );
}

/** One basket of the cart. */
export function CartOverlayShimmer() {
  return (
    <View
      className="h-[140px] flex-row rounded-[40px] overflow-hidden bg-white"
      style={{ boxShadow: "0 4px 25px rgba(0,0,0,0.08)" }}
    >
      <ShimmerBox tone="gray100" className="w-36 h-full">
        <View
          className="absolute top-3 left-3 w-[60px] h-6 bg-white/95 rounded-full border border-gray-100 items-center justify-center"
          style={SHADOW_SM}
        >
          <ShimmerBox tone="gray100" className="w-8 h-2 rounded-full" />
        </View>
      </ShimmerBox>
      <View className="flex-1 p-4 pr-12 justify-between">
        <View className="gap-1.5">
          <View className="flex-row items-center gap-1.5 mb-1">
            <View className="w-3 h-3 rounded-full bg-gray-100" />
            <View className="w-12 h-2 bg-gray-100 rounded" />
          </View>
          <ShimmerBox className="h-5 w-3/4 rounded-lg" />
          <ShimmerBox tone="gray100" className="h-3 w-1/2 rounded-lg" />
        </View>
        <View className="border-t border-gray-50 pt-2.5">
          <View className="w-10 h-2 bg-gray-50 rounded mb-1.5" />
          <ShimmerBox className="h-6 w-32 rounded-lg" />
        </View>
      </View>
      <View className="absolute top-3 right-3 w-9 h-9 rounded-2xl bg-gray-50" />
    </View>
  );
}

/** Current orders. */
export function CurrentOrderCardShimmer({ count = 1 }: { count?: number }) {
  return (
    <View>
      {times(count).map((i) => (
        <View key={i} className="mb-3">
          <View className="absolute inset-0 bg-[#F9FAFB] rounded-[40px]" />
          <ShimmerEnter index={i}>
            <View
              className="h-[140px] flex-row overflow-hidden rounded-[40px] bg-white border border-gray-100"
              style={{ boxShadow: "0 4px 15px rgba(0,0,0,0.03)" }}
            >
              <ShimmerBox tone="gray100" className="w-36 h-full">
                <View className="absolute top-4 left-4 h-6 w-16 bg-white/60 rounded-3xl" />
                <View className="absolute bottom-3 right-3 h-5 w-16 bg-black/5 rounded-xl" />
              </ShimmerBox>
              <View className="flex-1 p-4 justify-between">
                <View className="gap-3">
                  <View className="gap-1.5">
                    <View className="flex-row items-center gap-1.5">
                      <View className="w-3 h-3 bg-gray-200/60 rounded-md" />
                      <View className="h-2 w-12 bg-gray-100 rounded-full" />
                    </View>
                    <View className="h-5 w-3/4 bg-gray-100 rounded-lg" />
                  </View>
                  <View className="h-3 w-1/2 bg-gray-50 rounded-md opacity-60" />
                </View>
                <View className="gap-2 pt-2 border-t border-gray-50">
                  <View className="h-2 w-20 bg-gray-50 rounded-full opacity-50" />
                  <View className="h-6 w-28 bg-gray-100 rounded-md" />
                </View>
              </View>
            </View>
          </ShimmerEnter>
          <View className="px-4 py-2 flex-row items-center justify-between">
            <View className="flex-row items-center gap-3">
              <View className="w-8 h-8 rounded-full bg-gray-100/80" style={SHADOW_SM} />
              <View className="flex-row items-center gap-2">
                <View className="h-3 w-16 bg-gray-200/50 rounded-md" />
                <View className="w-1 h-1 rounded-full bg-gray-200" />
                <View className="h-3 w-32 bg-gray-100/40 rounded-md" />
              </View>
            </View>
            <View className="w-7 h-7 rounded-full bg-gray-100/40" />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Orders above the conversations. */
export function RecentOrderCardShimmer({ count = 3 }: { count?: number }) {
  return (
    <View className="flex-row gap-3">
      {times(count).map((i) => (
        <View key={i} className="w-[130px]">
          <View
            className="absolute inset-0 bg-[#F9FAFB] rounded-t-[32px] rounded-b-[24px]"
            style={{ boxShadow: "0 0 12px rgba(0,0,0,0.08)" }}
          />
          <ShimmerEnter index={i}>
            <View
              className="overflow-hidden rounded-[32px] bg-gray-100"
              style={{
                aspectRatio: 4 / 5,
                boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1), 0 2px 4px -2px rgba(0,0,0,0.1)",
              }}
            >
              <ShimmerBox className="absolute inset-0" />
              <View className="absolute top-3 right-3 w-7 h-7 rounded-xl bg-black/10 border border-white/10" />
              <View pointerEvents="none" className="absolute inset-x-0 bottom-0 h-2/3">
                <Scrim to="t" from="rgba(0,0,0,0.6)" end="rgba(0,0,0,0)" />
              </View>
              <View className="flex-1 p-3 justify-end gap-1.5">
                <ShimmerBox tone="white40" className="h-4 w-4/5 rounded-md" />
                <ShimmerBox tone="white20" className="h-2 w-3/5 rounded-full" />
                <ShimmerBox tone="white40" className="mt-1 h-5 w-14 rounded-lg" />
              </View>
            </View>
          </ShimmerEnter>
          <View className="pt-2 pb-1.5 px-3 flex-row items-center gap-1.5">
            <View className="w-4 h-4 rounded-full bg-gray-200/80" />
            <View className="h-2 w-14 bg-gray-200/60 rounded-full" />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Reviews of a restaurant. */
export function ReviewItemShimmer({ count = 3 }: { count?: number }) {
  return (
    <View className="gap-6">
      {times(count).map((i) => (
        <ShimmerEnter key={i} index={i} className={`gap-3 pb-6 ${i < count - 1 ? "border-b border-gray-100" : ""}`}>
          <View className="flex-row items-start gap-3">
            <ShimmerBox className="w-10 h-10 rounded-full" />
            <View className="flex-1 gap-1">
              <ShimmerBox className="h-4 w-32 rounded" />
              <ShimmerBox tone="gray100" className="h-3 w-40 rounded" />
            </View>
          </View>
          <ShimmerBox tone="gray100" className="h-3 w-24 rounded" />
          <View className="gap-2">
            <ShimmerBox tone="gray100" className="h-3.5 w-full rounded" />
            <ShimmerBox tone="gray100" className="h-3.5 w-5/6 rounded" />
            <ShimmerBox tone="gray100" className="h-3.5 w-3/4 rounded" />
          </View>
        </ShimmerEnter>
      ))}
    </View>
  );
}

/** Saved addresses. */
export function SavedAddressesShimmer({ count = 3 }: { count?: number }) {
  return (
    <>
      {times(count).map((i) => (
        <ShimmerEnter key={i} index={i}>
          <View
            className="h-[120px] flex-row overflow-hidden rounded-[36px] bg-white border border-gray-100/30"
            style={{ boxShadow: "0 4px 25px rgba(0,0,0,0.08)" }}
          >
            <View className="w-28 h-full bg-slate-50 items-center justify-center border-r border-gray-100">
              <ShimmerBox tone="gray100" className="w-10 h-10 rounded-full" />
              <View
                className="absolute top-3 left-3 w-14 h-5 bg-white/95 rounded-full border border-gray-100"
                style={SHADOW_SM}
              />
            </View>
            <View className="flex-1 p-3.5 pr-12 justify-center gap-2">
              <View className="h-2 w-8 bg-gray-100 rounded-full opacity-60" />
              <ShimmerBox tone="gray100" className="h-4 w-32 rounded-lg" />
              <ShimmerBox tone="gray50" className="h-3 w-full rounded-full" />
            </View>
            <View className="absolute top-3 right-4 w-8 h-8 rounded-2xl bg-gray-100/50" />
          </View>
        </ShimmerEnter>
      ))}
    </>
  );
}

/** Voucher tickets. */
export function PromoVoucherCardShimmer({ count = 3 }: { count?: number }) {
  const { width } = useWindowDimensions();
  return (
    <>
      {times(count).map((i) => (
        <View
          key={i}
          className="p-3.5 pr-12 rounded-[28px] border-[3px] border-gray-100 bg-white overflow-hidden"
          style={{ boxShadow: "0 0 15px rgba(0,0,0,0.06)" }}
        >
          <View className="flex-row items-center gap-2.5 mb-2">
            <View className="w-8 h-8 rounded-xl bg-gray-100" />
            <View className="h-3 w-32 bg-gray-100 rounded-lg" />
          </View>
          <View className="flex-row items-end gap-2">
            <View className="h-8 w-24 bg-gray-100 rounded-xl" />
            <View className="h-4 w-16 bg-gray-50 rounded-lg" />
          </View>
          <View className="mt-2.5 flex-row items-center gap-2.5">
            <View className="h-3 w-20 bg-gray-50 rounded-lg" />
            <View className="w-1 h-1 rounded-full bg-gray-100" />
            <View className="h-3 w-28 bg-gray-50 rounded-lg" />
          </View>
          <View className="absolute top-1/2 right-4 w-7 h-7 rounded-full bg-gray-50" />
          <SweepLight width={width} color="rgba(243,244,246,0.5)" />
        </View>
      ))}
    </>
  );
}
