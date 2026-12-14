import React from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatVnd } from "@repo/lib";
import type { Restaurant } from "@repo/types";
import {
  ChevronLeft,
  ChevronRight,
  ImageWithFallback,
  MapPin,
  Navigation,
  Pressable,
  Star,
  Store,
  Truck,
} from "@repo/ui";
import { usePageWidth, Scrim } from "@repo/app-ui";
import { TextShimmer } from "@/components/shimmer";
import { CLOSED_PHOTO } from "@/shared/closedPhoto";
import { TABLET_HEADER } from "@/shared/tablet";
import { RestaurantVouchers } from "./RestaurantVouchers";

/** The two columns of the restaurant page on a tablet, and the dishes in the right one. */
export function useWideRestaurant() {
  const { top } = useSafeAreaInsets();
  const width = usePageWidth();
  const isBroad = width >= 1000;
  const side = isBroad ? 28 : 24;
  const gap = isBroad ? 28 : 24;
  const left = isBroad ? Math.min(380, Math.round(width * 0.3)) : 260;
  const right = width - 2 * side - gap - left;
  return { top: top + TABLET_HEADER, side, gap, left, right, isBroad, columns: right >= 700 ? 3 : 2 };
}

interface WideInfoProps {
  restaurant: Restaurant;
  avatarUrl?: string;
  shipping: {
    isLoading: boolean;
    distance: number;
    baseFee: number;
    finalFee: number;
    hasFreeship: boolean;
    isOverDistance: boolean;
  };
  onBack: () => void;
  onReviews: () => void;
}

/** Left column: the name, where it is, what the delivery costs, and the rating on a picture (web `RestaurantDetail`). */
export function WideInfo({ restaurant, avatarUrl, shipping, onBack, onReviews }: WideInfoProps) {
  const { isBroad } = useWideRestaurant();
  const insets = useSafeAreaInsets();
  const nameSize = isBroad ? 50 : 38;
  const { isLoading, distance, baseFee, finalFee, hasFreeship, isOverDistance } = shipping;
  const isCheaper = hasFreeship && finalFee < baseFee;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ gap: 18, paddingTop: 4, paddingBottom: insets.bottom + 32 }}
    >
      <Pressable
        onPress={onBack}
        accessibilityLabel="Back"
        className="h-11 w-11 items-center justify-center rounded-full border border-gray-100 bg-white active:scale-90"
        style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}
      >
        <ChevronLeft size={22} color="#1A1A1A" />
      </Pressable>
      <Text
        className="font-anton font-bold uppercase text-[#1A1A1A]"
        style={{ fontSize: nameSize, lineHeight: Math.round(nameSize * 1.18), letterSpacing: -0.4 }}
      >
        {restaurant.name}
      </Text>
      {restaurant.description ? (
        <Text className="text-[14px] leading-[22px] text-[#525252]">{restaurant.description}</Text>
      ) : null}
      {restaurant.address ? (
        <View className="flex-row items-start gap-2.5">
          <View className="h-7 w-7 items-center justify-center rounded-full bg-[#1A1A1A]/[0.06]">
            <MapPin size={14} color="#1A1A1A" strokeWidth={2.25} />
          </View>
          <Text className="flex-1 pt-1 text-[14px] font-medium leading-[20px] text-[#1A1A1A]">
            {restaurant.address}
          </Text>
        </View>
      ) : null}

      {isLoading || distance > 0 ? (
        <View className="flex-row items-center border-y border-gray-200 py-4">
          <Fact icon={<Navigation size={20} color="#1A1A1A" />} label="Distance">
            {isLoading ? <TextShimmer width={56} height={18} /> : `${distance.toFixed(1)} km`}
          </Fact>
          <View className="mx-3 h-9 w-px bg-gray-200" />
          <Fact icon={<Truck size={20} color="#1A1A1A" />} label="Delivery" was={isCheaper ? formatVnd(baseFee) : null}>
            {isLoading ? (
              <TextShimmer width={64} height={18} />
            ) : isOverDistance ? (
              "Out of range"
            ) : (
              formatVnd(isCheaper ? finalFee : baseFee)
            )}
          </Fact>
        </View>
      ) : null}

      <Pressable
        onPress={onReviews}
        accessibilityLabel="View reviews"
        className="w-full overflow-hidden rounded-[36px] bg-gray-100 active:scale-[0.98]"
        style={{ aspectRatio: isBroad ? 16 / 11 : 1, boxShadow: "0 10px 30px rgba(0,0,0,0.1)" }}
      >
        <ImageWithFallback
          src={avatarUrl || restaurant.imageUrl || ""}
          placeholderMode="vertical"
          className="h-full w-full"
          containerClassName="h-full w-full"
          contentFit="cover"
        />
        <View
          className="absolute bottom-3 left-3 right-3 h-[68px] flex-row items-center gap-3 rounded-[26px] border border-white/60 bg-white/90 pl-4 pr-3"
          style={{ boxShadow: "0 8px 20px rgba(0,0,0,0.12)" }}
        >
          <Star size={22} color="#FACC15" fill="#FACC15" />
          <Text className="font-anton text-[26px] font-bold leading-[36px] text-[#1A1A1A]">
            {restaurant.rating ? Number(restaurant.rating).toFixed(1).replace(".", ",") : "–"}
          </Text>
          <Text numberOfLines={2} className="flex-1 text-xs font-bold text-gray-500">
            View reviews
          </Text>
          <View className="h-9 w-9 items-center justify-center rounded-full bg-[#1A1A1A]">
            <ChevronRight size={18} color="#fff" />
          </View>
        </View>
      </Pressable>
    </ScrollView>
  );
}

interface FactProps {
  icon: React.ReactNode;
  label: string;
  /** Struck through. */
  was?: string | null;
  children: React.ReactNode;
}

function Fact({ icon, label, was, children }: FactProps) {
  return (
    <View className="min-w-0 flex-1 flex-row items-center gap-2.5">
      {icon}
      <View className="min-w-0 flex-1">
        <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{label}</Text>
        {typeof children === "string" ? (
          <Text numberOfLines={1} adjustsFontSizeToFit className="font-anton text-[17px] leading-[24px] text-[#1A1A1A]">
            {children}
          </Text>
        ) : (
          children
        )}
        {was ? <Text className="text-[10px] font-bold text-gray-400 line-through">{was}</Text> : null}
      </View>
    </View>
  );
}

interface WideHeroProps {
  coverImageUrl?: string;
  restaurantId: number | null;
  isClosed: boolean;
  isSaved: boolean;
  isSaving: boolean;
  onToggleSaved: () => void;
}

/** On top of the menu: the photo, with the vouchers on it. */
export function WideHero({ coverImageUrl, restaurantId, isClosed, isSaved, isSaving, onToggleSaved }: WideHeroProps) {
  return (
    <View className="mb-3 w-full overflow-hidden rounded-[40px] bg-gray-100" style={{ aspectRatio: 16 / 8 }}>
      <ImageWithFallback
        src={coverImageUrl}
        placeholderMode="horizontal"
        className="h-full w-full"
        containerClassName="h-full w-full"
        contentFit="cover"
        style={isClosed ? CLOSED_PHOTO : undefined}
      />
      {isClosed ? <View style={StyleSheet.absoluteFill} className="bg-primary/20" /> : null}
      <Scrim to="t" from="rgba(0,0,0,0.35)" end="rgba(0,0,0,0)" style={{ top: undefined, height: "50%" }} />

      {isClosed ? (
        <View className="absolute left-5 top-5 h-11 flex-row items-center gap-2 rounded-2xl bg-red-600 px-4">
          <Store size={16} color="#fff" strokeWidth={3} />
          <Text className="font-anton text-sm uppercase tracking-wide text-white">Store closed</Text>
        </View>
      ) : null}
      <Pressable
        onPress={onToggleSaved}
        disabled={isSaving}
        accessibilityLabel={isSaved ? "Saved" : "Save venue"}
        className={`absolute right-5 top-5 h-11 flex-row items-center gap-2 rounded-2xl border-2 px-4 active:scale-95 ${
          isSaved ? "border-white/10 bg-[#1A1A1A]" : "border-white/30 bg-black/40"
        }`}
      >
        {isSaving ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Star size={17} color={isSaved ? "#FBBF24" : "#fff"} fill={isSaved ? "#FBBF24" : "transparent"} />
        )}
        <Text className="font-anton text-[13px] uppercase tracking-widest text-white">
          {isSaved ? "Saved" : "Save venue"}
        </Text>
      </Pressable>

      <View className="absolute bottom-4 left-4 right-4 items-end" pointerEvents="box-none">
        <RestaurantVouchers restaurantId={restaurantId} isOnPhoto />
      </View>
    </View>
  );
}
