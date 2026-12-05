import React from "react";
import { ActivityIndicator, Text, View, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ImageWithFallback, Star, Pressable } from "@repo/ui";
import { Scrim, useIsTablet } from "@repo/app-ui";
import { CLOSED_PHOTO } from "@/shared/closedPhoto";

interface RestaurantHeroProps {
  coverImageUrl?: string;
  restaurantName: string;
  numericRestaurantId: number | null;
  favorited: boolean;
  isMutating: boolean;
  onToggleFavorite: (id: number, name: string) => void;
  status?: string;
}

/** How far the page starts below the top, which leaves that much more of the photo to be seen on a tablet. */
export const useHeroSpace = () => (useIsTablet() ? 160 : 60);

/** 160px cover photo (plus the status bar) that fades into the page background, with the Save (favorite) pill. */
export function RestaurantHero({
  coverImageUrl,
  restaurantName,
  numericRestaurantId,
  favorited,
  isMutating,
  onToggleFavorite,
  status,
}: RestaurantHeroProps) {
  const isClosed = !!status && status !== "OPEN";
  const { top } = useSafeAreaInsets();
  const height = useHeroSpace() + 100;

  return (
    <View className="absolute top-0 left-0 right-0 overflow-hidden" style={{ height: height + top }}>
      <ImageWithFallback
        src={coverImageUrl}
        placeholderMode="horizontal"
        className="w-full h-full"
        contentFit="cover"
        style={isClosed ? CLOSED_PHOTO : undefined}
      />
      {isClosed && <View style={StyleSheet.absoluteFill} className="bg-primary/20" />}

      {/* Fade into #F7F7F7 */}
      <Scrim
        to="t"
        from="rgba(247,247,247,1)"
        via="rgba(247,247,247,0.8)"
        end="rgba(247,247,247,0)"
        style={{ top: undefined, height: 160 }}
      />

      <Pressable
        onPress={() => numericRestaurantId && onToggleFavorite(numericRestaurantId, restaurantName)}
        disabled={isMutating}
        style={{ top: top + 16, boxShadow: "0 25px 50px rgba(0,0,0,0.25)" }}
        className={`absolute right-4 z-10 border-2 px-4 py-2 rounded-[20px] flex-row items-center gap-2 active:scale-95 ${
          favorited ? "bg-[#1A1A1A] border-white/10" : "bg-black/30 border-white/30"
        }`}
      >
        {isMutating ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <Star size={16} color={favorited ? "#FBBF24" : "#fff"} fill={favorited ? "#FBBF24" : "transparent"} />
        )}
        <Text className="text-white text-[11px] font-anton uppercase tracking-widest">
          {favorited ? "Saved" : "Save"}
        </Text>
      </Pressable>
    </View>
  );
}

export function RestaurantAvatar({ avatarUrl }: { avatarUrl?: string }) {
  return (
    <View
      className="w-[120px] h-[120px] rounded-[30px] bg-white border-4 border-white"
      style={{ boxShadow: "0 4px 6px rgba(0,0,0,0.1)" }}
    >
      <View className="flex-1 rounded-[28px] overflow-hidden">
        <ImageWithFallback
          src={avatarUrl || ""}
          placeholderMode="vertical"
          className="w-full h-full"
          contentFit="cover"
        />
      </View>
    </View>
  );
}
