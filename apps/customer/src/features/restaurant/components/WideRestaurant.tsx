import React from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatVnd } from "@repo/lib";
import type { Restaurant } from "@repo/types";
import { ChevronRight, ImageWithFallback, MapPin, Navigation, Pressable, Star, Store, Truck } from "@repo/ui";
import { lift, usePageWidth } from "@repo/app-ui";
import { TextShimmer } from "@/components/shimmer";
import { CLOSED_PHOTO } from "@/shared/closedPhoto";
import { TABLET_HEADER } from "@/shared/tablet";
import { PhotoGlass } from "./PhotoGlass";
import { WideVouchers } from "./WideVouchers";

/** Of the photo, below where the bar at the top of the app fades out. */
export const HERO_TOP = 14;

/** The accents of the first line reach out of it, and would be cut off. */
const ACCENT_ROOM = { paddingTop: 8, marginTop: -8 };
const PHOTO_SHADOW = lift(6, "0 10px 15px -3px rgba(0,0,0,0.1)");
const GLASS_SHADOW = lift(8, "0 -4px 24px rgba(0,0,0,0.18)");

/** The two columns of the restaurant page on a tablet, and the dishes in the right one. */
export function useWideRestaurant() {
  const { top } = useSafeAreaInsets();
  const width = usePageWidth();
  const isBroad = width >= 1000;
  const side = isBroad ? 28 : 20;
  const gap = isBroad ? 28 : 20;
  const left = isBroad ? Math.min(380, Math.round(width * 0.3)) : 240;
  const right = width - 2 * side - gap - left;
  // However narrow, three dishes next to each other
  const cardGap = isBroad ? 16 : 10;
  const cardWidth = Math.floor((right - 2 * cardGap) / 3);
  // How far the shadow of a dish may reach out of the right column
  const edge = Math.round(gap / 2);
  return { top: top + TABLET_HEADER, side, gap, edge, left, right, isBroad, cardGap, cardWidth };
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
  onReviews: () => void;
}

/** Left column: the name, where it is, what the delivery costs, and the rating on a picture (web `RestaurantDetail`). */
export function WideInfo({ restaurant, avatarUrl, shipping, onReviews }: WideInfoProps) {
  const { isBroad, left } = useWideRestaurant();
  const insets = useSafeAreaInsets();
  // Web: `text-[62px]`, too much for a tablet, `letter-spacing: -0.01em`. Its lines are 1.1 apart, where the grave of an À touches the letters
  // above it and turns their Ơ into an Ợ
  const nameSize = isBroad ? 52 : 38;
  const photoHeight = Math.round(isBroad ? (left * 11) / 16 : left);
  const photo = avatarUrl || restaurant.imageUrl || "";
  const rating = Number(restaurant.rating) || 0;
  const { isLoading, distance, baseFee, finalFee, hasFreeship, isOverDistance } = shipping;
  const isCheaper = hasFreeship && finalFee < baseFee;

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ gap: 16, paddingTop: 16, paddingBottom: insets.bottom + 32 }}
    >
      <Text
        className="font-anton font-bold uppercase text-[#1A1A1A]"
        style={[
          { fontSize: nameSize, lineHeight: Math.round(nameSize * 1.2), letterSpacing: -0.01 * nameSize },
          ACCENT_ROOM,
        ]}
      >
        {restaurant.name}
      </Text>
      {restaurant.description ? (
        <Text className="text-sm font-medium leading-[22px] tracking-tight text-gray-500">
          {restaurant.description}
        </Text>
      ) : null}
      {restaurant.address ? (
        <View className="flex-row items-start gap-2">
          <MapPin size={16} color="#6B7280" strokeWidth={2.2} style={{ marginTop: 2 }} />
          <Text className="flex-1 text-sm font-semibold leading-5 tracking-tight text-[#1A1A1A]">
            {restaurant.address}
          </Text>
        </View>
      ) : null}

      {isLoading || distance > 0 ? (
        <View className="my-6 flex-row items-center py-2">
          <Fact icon={<Navigation size={22} color="#1A1A1A" />} isOff={isOverDistance}>
            {isLoading ? (
              <TextShimmer width={60} height={22} />
            ) : isOverDistance ? (
              "Out of range"
            ) : (
              `${distance.toFixed(1)} km`
            )}
          </Fact>
          <View className="h-10 w-px bg-gray-200" />
          <Fact
            icon={<Truck size={22} color="#1A1A1A" />}
            isOff={isOverDistance}
            was={isCheaper && !isLoading && !isOverDistance ? formatVnd(baseFee) : null}
          >
            {isLoading ? (
              <TextShimmer width={80} height={22} />
            ) : isOverDistance ? (
              "Unable to deliver"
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
        style={[{ height: photoHeight }, PHOTO_SHADOW]}
      >
        <ImageWithFallback
          src={photo}
          placeholderMode="vertical"
          className="h-full w-full"
          containerClassName="h-full w-full"
          contentFit="cover"
        />
        {/* Like glass, over the whole width */}
        <View
          className="absolute bottom-0 left-0 right-0 h-[66px] overflow-hidden rounded-full bg-gray-100"
          style={GLASS_SHADOW}
        >
          <PhotoGlass src={photo} placeholderMode="vertical" width={left} height={photoHeight} opacity={0.5} />
          <View className="flex-1 flex-row items-center justify-center gap-3 rounded-full border border-white/30">
            <Star size={isBroad ? 24 : 20} color="#FACC15" fill="#FACC15" />
            <Text className="font-anton text-[26px] leading-[38px] text-[#1A1A1A]">
              {rating ? rating.toFixed(1).replace(".", ",") : "–"}
            </Text>
            <View className="h-8 w-px bg-[#1A1A1A]/10" />
            <View className="items-center">
              <Text className="text-[12px] font-bold text-[#1A1A1A]">View reviews</Text>
              <View className="mt-0.5 flex-row gap-0.5">
                {[1, 2, 3, 4, 5].map((i) => {
                  const color = i <= Math.floor(rating) ? "#FACC15" : "#D1D5DB";
                  return <Star key={i} size={8} color={color} fill={i <= Math.floor(rating) ? color : "transparent"} />;
                })}
              </View>
            </View>
            <View className="ml-1 h-8 w-8 items-center justify-center rounded-full bg-[#1A1A1A]">
              <ChevronRight size={16} color="#fff" />
            </View>
          </View>
        </View>
      </Pressable>
    </ScrollView>
  );
}

interface FactProps {
  icon: React.ReactNode;
  isOff: boolean;
  /** Struck through. */
  was?: string | null;
  children: React.ReactNode;
}

function Fact({ icon, isOff, was, children }: FactProps) {
  return (
    <View className="min-w-0 flex-1 items-center gap-1 px-1">
      {icon}
      <View className="flex-row flex-wrap items-center justify-center gap-x-1.5">
        {was ? <Text className="text-xs font-semibold text-gray-400 line-through">{was}</Text> : null}
        {typeof children === "string" ? (
          <Text
            className={`text-center text-base font-bold tracking-tight ${isOff ? "text-gray-400" : "text-[#1A1A1A]"}`}
          >
            {children}
          </Text>
        ) : (
          children
        )}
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
  const { right } = useWideRestaurant();
  const height = Math.round(right / 2);
  return (
    <View className="mb-6 w-full overflow-hidden rounded-[40px] bg-gray-100" style={{ height }}>
      <ImageWithFallback
        src={coverImageUrl}
        placeholderMode="horizontal"
        className="h-full w-full"
        containerClassName="h-full w-full"
        contentFit="cover"
        style={isClosed ? CLOSED_PHOTO : undefined}
      />
      {isClosed ? <View style={StyleSheet.absoluteFill} className="bg-primary/20" /> : null}

      {isClosed ? (
        <View
          className="absolute left-0 top-8 h-[52px] flex-row items-center gap-3 rounded-r-[32px] border-y border-r border-white/20 bg-red-600 pl-7 pr-9"
          style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)" }}
        >
          <Store size={22} color="#fff" strokeWidth={3} />
          <Text className="font-anton text-[18px] uppercase leading-[28px] tracking-[3px] text-white">
            Store closed
          </Text>
        </View>
      ) : (
        <WideVouchers restaurantId={restaurantId} src={coverImageUrl} width={right} height={height} />
      )}
      <Pressable
        onPress={onToggleSaved}
        disabled={isSaving}
        accessibilityLabel={isSaved ? "Saved" : "Save venue"}
        className={`absolute right-8 top-6 h-[50px] flex-row items-center gap-3 rounded-[24px] border-2 border-white/20 px-6 active:scale-95 ${
          isSaved ? "bg-black/60" : "bg-black/40"
        }`}
      >
        {isSaving ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Star size={20} color={isSaved ? "#EF4444" : "#fff"} fill={isSaved ? "#EF4444" : "transparent"} />
        )}
        <Text className="font-anton text-[15px] uppercase leading-[24px] tracking-widest text-white">
          {isSaved ? "Saved" : "Save venue"}
        </Text>
      </Pressable>
    </View>
  );
}
