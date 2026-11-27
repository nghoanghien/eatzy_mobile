import React, { type ReactNode } from "react";
import { Text, View } from "react-native";
import { drawnAvatar, realPhoto } from "@repo/lib";
import { ShimmerBox } from "..";
import { ImageWithFallback, MoreVertical, Pressable, Star, type LucideIcon } from "@repo/ui";
import { TONES, type Label } from "./Pill";

const HEIGHT = 148;
export const CARD_SHADOW = { boxShadow: "0 5px 25px rgba(0,0,0,0.08)" } as const;
/** Name of the figure at the top of a card. */
const TINY = "text-[9px] font-bold uppercase tracking-widest text-gray-400";

interface RowCardProps {
  /** `#12` */
  number: string;
  title: string;
  photo?: string | null;
  /** For a person, who gets a drawing without a photo. A store gets the dark pattern of Eatzy. */
  person?: { gender?: string | null };
  status: Label;
  rating?: number;
  figure: { label: string; value: string };
  /** Below the title. */
  detail: string;
  /** At the bottom, with a small icon. */
  fact: { icon: LucideIcon; text: string; isWarning?: boolean };
  onPress: () => void;
  /** Opens what can be done with it. */
  onMore: () => void;
}

/** One row of a list: a photo with the state on it, and the facts next to it, as in the order history of customers. */
export function RowCard(props: RowCardProps) {
  const { number, title, person, status, rating, figure, detail, fact, onPress, onMore } = props;
  const photo = realPhoto(props.photo);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={title}
      className="relative w-full flex-row overflow-hidden rounded-[34px] bg-white active:scale-[0.98]"
      style={[CARD_SHADOW, { height: HEIGHT }]}
    >
      <View className="h-full w-36 bg-gray-100">
        {photo || !person ? (
          <>
            <ImageWithFallback
              source={photo}
              placeholderMode={person ? "icon" : "vertical"}
              fallbackSource={person && drawnAvatar(title, person.gender)}
              // The face of a person is in the upper part
              contentPosition="top"
              containerClassName="w-full h-full"
            />
            <View className="absolute inset-0 bg-black/10" />
          </>
        ) : (
          <ImageWithFallback
            source={drawnAvatar(title, person.gender)}
            placeholderMode="icon"
            containerClassName="w-full h-full bg-gray-100 pt-8"
            contentFit="contain"
            contentPosition="bottom"
          />
        )}
        <View className="absolute left-3 top-3 max-w-[120px] flex-row items-center gap-1.5 rounded-full border border-white/40 bg-white/95 py-1 pl-2 pr-2.5">
          <View className="h-2 w-2 rounded-full" style={{ backgroundColor: TONES[status.tone].dot }} />
          <Text numberOfLines={1} className="shrink text-[10px] font-bold text-gray-800">
            {status.label}
          </Text>
        </View>
        {rating ? (
          <View className="absolute bottom-3 right-3 flex-row items-center gap-1 rounded-xl border border-white/5 bg-black/40 px-2 py-1">
            <Star size={10} color="#FBBF24" fill="#FBBF24" />
            <Text className="text-[10px] font-semibold text-white">{rating.toFixed(1)}</Text>
          </View>
        ) : null}
      </View>

      <View className="min-w-0 flex-1 justify-between p-4">
        <View>
          <View className="flex-row items-start justify-between gap-2">
            <Text className={`mt-1 ${TINY}`}>{figure.label}</Text>
            <Text className="overflow-hidden rounded-xl bg-gray-100 px-2 py-1 text-[10px] font-bold text-gray-400">
              {number}
            </Text>
          </View>
          <Text numberOfLines={1} className="-mt-1 font-anton text-xl font-semibold leading-[30px] text-gray-800">
            {figure.value}
          </Text>
          <Text numberOfLines={1} className="mt-1 text-[14px] font-bold tracking-tight text-gray-800">
            {title}
          </Text>
          <Text numberOfLines={1} className="mt-0.5 text-[11px] font-medium italic text-gray-500">
            {detail}
          </Text>
        </View>
        <View className="flex-row items-start gap-1 pr-11">
          <fact.icon size={11} color={fact.isWarning ? "#D97706" : "#9CA3AF"} style={{ marginTop: 1 }} />
          <Text
            numberOfLines={2}
            className={`flex-1 text-[10px] leading-[14px] ${fact.isWarning ? "font-bold text-amber-600" : "font-medium text-gray-400"}`}
          >
            {fact.text}
          </Text>
        </View>
      </View>

      <MoreButton of={title} onPress={onMore} className="absolute bottom-3 right-3" />
    </Pressable>
  );
}

interface MoreButtonProps {
  of: string;
  onPress: () => void;
  className?: string;
}

export function MoreButton({ of, onPress, className = "" }: MoreButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={`Actions for ${of}`}
      className={`h-9 w-9 items-center justify-center rounded-2xl bg-gray-100/80 active:scale-90 ${className}`}
    >
      <MoreVertical size={16} color="#9CA3AF" />
    </Pressable>
  );
}

/** Cards of a list that wait for their data. */
export const CardFrame = ({ height = HEIGHT, children }: { height?: number; children: ReactNode }) => (
  <View className="relative w-full flex-row overflow-hidden rounded-[34px] bg-white" style={[CARD_SHADOW, { height }]}>
    {children}
  </View>
);

/** The shape of the card above, while it is loading. */
export function RowCardShimmer() {
  return (
    <CardFrame>
      <View className="h-full w-36">
        <ShimmerBox className="h-full w-full" />
        <View className="absolute left-3 top-3 h-6 w-20 rounded-full bg-white/80" />
        <View className="absolute bottom-3 right-3 h-6 w-11 rounded-xl bg-white/50" />
      </View>
      <View className="flex-1 justify-between p-4">
        <View>
          <View className="flex-row items-center justify-between">
            <View className="h-2 w-16 rounded-full bg-gray-100" />
            <View className="h-6 w-11 rounded-xl bg-gray-100" />
          </View>
          <ShimmerBox tone="gray100" className="h-6 w-20 rounded-lg" />
          <ShimmerBox tone="gray100" className="mt-3 h-4 w-36 rounded-md" />
          <ShimmerBox tone="gray100" className="mt-2 h-3 w-28 rounded-md" />
        </View>
        <ShimmerBox tone="gray100" className="h-3 w-24 rounded-md" />
      </View>
      <View className="absolute bottom-3 right-3 h-9 w-9 rounded-2xl bg-gray-100/80" />
    </CardFrame>
  );
}
