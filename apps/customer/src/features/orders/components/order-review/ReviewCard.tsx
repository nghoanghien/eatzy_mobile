import React from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { ImageWithFallback, MotiView, Quote, Send, ShieldCheck, Star, Store, Truck } from "@repo/ui";
import { Scrim } from "@/components/ui/Scrim";

const RATING_LABELS: Record<number, string> = {
  1: "Very bad",
  2: "Could be better",
  3: "Okay",
  4: "Great",
  5: "Perfect!",
};

export interface ReviewCardProps {
  variant: "restaurant" | "driver";
  /** Display name shown over the cover. */
  name: string;
  imageUrl?: string | null;
  isReviewed: boolean;
  rating: number;
  setRating: (rating: number) => void;
  comment: string;
  setComment: (comment: string) => void;
  onSubmit: (rating: number, comment: string) => void;
  isSubmitting: boolean;
  /** Placeholder card when the order had no driver. */
  unavailable?: boolean;
}

/**
 * Review form used for both the restaurant and the driver (the web ships two near-identical
 * components; on mobile one parameterised card keeps them in sync).
 */
export function ReviewCard({
  variant,
  name,
  imageUrl,
  isReviewed,
  rating,
  setRating,
  comment,
  setComment,
  onSubmit,
  isSubmitting,
  unavailable,
}: ReviewCardProps) {
  const isRestaurant = variant === "restaurant";
  const BadgeIcon = isRestaurant ? Store : Truck;
  const title = isRestaurant ? "How was the meal?" : "How was the delivery?";
  const hint = isRestaurant
    ? "Your feedback helps us refine the culinary series."
    : "Tell us how your driver did today.";

  return (
    <MotiView
      key={isReviewed ? "submitted" : "form"}
      from={{ opacity: 0, translateY: 20 }}
      animate={{ opacity: 1, translateY: 0 }}
    >
      <View
        className={`${isReviewed ? "bg-white/95" : "bg-white/50"} rounded-[40px] border border-white/40 overflow-hidden`}
        style={{ minHeight: 500, boxShadow: "0 8px 40px rgba(0,0,0,0.05)" }}
      >
        {/* Cover */}
        <View className="relative overflow-hidden bg-gray-900 rounded-b-[40px]" style={{ height: 144 }}>
          <ImageWithFallback
            src={imageUrl || ""}
            placeholderMode={isRestaurant ? "horizontal" : "avatar"}
            containerClassName="absolute inset-0"
            className="w-full h-full"
            contentFit="cover"
          />
          <Scrim to="t" from="rgba(0,0,0,0.9)" via="rgba(0,0,0,0.4)" end="rgba(0,0,0,0.2)" />
          <View className="flex-1 p-5 justify-between">
            <View className="flex-row justify-between items-start">
              <View className="px-3 py-1 bg-lime-500/90 rounded-full flex-row items-center gap-2">
                <BadgeIcon size={12} color="#000" />
                <Text className="text-[9px] font-anton text-black uppercase tracking-widest">
                  {isRestaurant ? "Restaurant" : "Driver"}
                </Text>
              </View>
              <View className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 items-center justify-center">
                <Quote size={20} color="rgba(255,255,255,0.5)" />
              </View>
            </View>
            <View>
              <Text className="text-[10px] font-anton text-lime-400 uppercase tracking-[4px] mb-1">Series / Review</Text>
              <Text numberOfLines={1} className="font-anton text-2xl text-white uppercase">{name}</Text>
            </View>
          </View>
        </View>

        {/* Body */}
        <View className="flex-1 bg-white p-4 rounded-b-[40px]">
          {unavailable ? (
            <View className="flex-1 items-center justify-center py-16 gap-2">
              <Truck size={36} color="#D1D5DB" />
              <Text className="font-anton text-lg text-gray-300 uppercase">No driver for this order</Text>
            </View>
          ) : !isReviewed ? (
            <>
              <View className="mb-4">
                <Text className="font-anton text-lg text-black uppercase mb-2">{title}</Text>
                <Text className="text-[11px] text-gray-400 font-medium italic">{hint}</Text>
              </View>

              <View className="flex-row items-center gap-2 mb-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Pressable key={s} onPress={() => setRating(s)} className="active:scale-90">
                    <Star size={40} color={s <= rating ? "#FACC15" : "#E5E7EB"} fill={s <= rating ? "#FACC15" : "transparent"} />
                  </Pressable>
                ))}
              </View>
              <Text className="h-5 text-sm font-anton text-amber-600 uppercase mb-4">{rating > 0 ? RATING_LABELS[rating] : ""}</Text>

              <TextInput
                value={comment}
                onChangeText={setComment}
                multiline
                placeholder="Share more details (optional)..."
                placeholderTextColor="#9CA3AF"
                textAlignVertical="top"
                className="bg-gray-50 rounded-3xl p-4 min-h-[110px] text-[14px] font-medium text-[#1A1A1A] border border-gray-100"
              />

              <Pressable
                disabled={rating === 0 || isSubmitting}
                onPress={() => onSubmit(rating, comment)}
                className="mt-5 h-14 rounded-[24px] bg-black flex-row items-center justify-center gap-2 active:scale-[0.98]"
                style={{ opacity: rating === 0 || isSubmitting ? 0.4 : 1 }}
              >
                {isSubmitting ? <ActivityIndicator color="#fff" /> : <Send size={18} color="#fff" />}
                <Text className="text-base text-white font-anton uppercase tracking-widest">Submit review</Text>
              </Pressable>
            </>
          ) : (
            <View className="items-center py-6 gap-4">
              <View className="w-16 h-16 rounded-full bg-lime-100 items-center justify-center">
                <ShieldCheck size={32} color="#65A30D" />
              </View>
              <Text className="font-anton text-xl text-black uppercase">Review submitted</Text>
              <View className="flex-row gap-1.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} size={26} color={s <= rating ? "#FACC15" : "#E5E7EB"} fill={s <= rating ? "#FACC15" : "transparent"} />
                ))}
              </View>
              {comment ? (
                <View className="bg-gray-50 rounded-3xl p-4 w-full">
                  <Text className="text-sm text-gray-600 italic leading-5">&quot;{comment}&quot;</Text>
                </View>
              ) : null}
            </View>
          )}
        </View>
      </View>
    </MotiView>
  );
}
