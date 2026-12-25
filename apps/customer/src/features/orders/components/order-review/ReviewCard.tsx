import React, { useState, type ReactNode } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { Image } from "expo-image";
import {
  ImageWithFallback,
  MotiView,
  Quote,
  Send,
  ShieldCheck,
  Star,
  Store,
  User,
  placeholderImages,
  Pressable,
} from "@repo/ui";
import { FocusRing } from "@/components/ui/FocusRing";
import { Scrim } from "@/components/ui/Scrim";

const CARD_SHADOW = "0 40px 100px rgba(0,0,0,0.05)";
const STARS = [1, 2, 3, 4, 5];

const COPY = {
  restaurant: {
    question: "How was the meal?",
    hint: "Your feedback helps us refine the culinary series.",
    placeholder: "Describe your dining experience...",
    corner: "Text / Feed",
    verified: "Verified review",
    level: "Satisfaction Level",
    score: "Gourmet Series Score",
    noComment: "An exceptional dining series. Highly recommended.",
  },
  driver: {
    question: "Was he friendly?",
    hint: "Your rating ensures high-quality logistical standards.",
    placeholder: "Feedback for the delivery partner...",
    corner: "Input / Log",
    verified: "Verified service",
    level: "Service Rating",
    score: "Logistics Series Score",
    noComment: "Prompt logistical delivery. Exceptional service.",
  },
} as const;

export interface ReviewCardProps {
  variant: keyof typeof COPY;
  name: string;
  imageUrl?: string | null;
  /** Shown under the driver's name. */
  licensePlate?: string | null;
  isReviewed: boolean;
  rating: number;
  setRating: (rating: number) => void;
  comment: string;
  setComment: (comment: string) => void;
  onSubmit: (rating: number, comment: string) => void;
  isSubmitting: boolean;
  /** The order never got a driver. */
  unavailable?: boolean;
}

/** Review form, or the review already sent, for the restaurant or the driver of an order. */
export function ReviewCard(props: ReviewCardProps) {
  const { variant, name, imageUrl, licensePlate, isReviewed, unavailable } = props;

  if (unavailable) {
    return (
      <View
        className="bg-white/40 rounded-[40px] border border-white/40 p-8 items-center justify-center"
        style={{ boxShadow: CARD_SHADOW }}
      >
        <View className="w-20 h-20 rounded-full bg-black/5 items-center justify-center mb-6">
          <User size={40} color="#D1D5DB" />
        </View>
        <Text className="text-[9px] font-anton text-gray-400 uppercase tracking-[4.5px] mb-4 text-center">
          Personnel Information
        </Text>
        <Text className="font-anton text-2xl uppercase tracking-tighter text-black text-center">
          Driver details pending
        </Text>
        <Text className="text-[11px] text-gray-400 mt-4 max-w-[200px] leading-[18px] italic text-center">
          The logistical personnel for this series has not been assigned.
        </Text>
      </View>
    );
  }

  return (
    <MotiView
      key={isReviewed ? "submitted" : "form"}
      from={{ opacity: 0, translateY: 20 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 300 }}
      className={`${isReviewed ? "bg-white/95" : "bg-white/40"} rounded-[40px] border border-white/40 min-h-[500px]`}
      style={{ boxShadow: CARD_SHADOW }}
    >
      {variant === "restaurant" ? (
        <RestaurantCover name={name} imageUrl={imageUrl} />
      ) : (
        <DriverCover name={name} imageUrl={imageUrl} licensePlate={licensePlate} />
      )}
      <View className="flex-1 bg-white p-4 rounded-b-[40px]">
        {isReviewed ? <SentReview {...props} /> : <ReviewForm {...props} />}
      </View>
    </MotiView>
  );
}

function Cover({ children }: { children: ReactNode }) {
  return <View className="h-36 overflow-hidden bg-gray-900 rounded-[40px]">{children}</View>;
}

function RestaurantCover({ name, imageUrl }: { name: string; imageUrl?: string | null }) {
  return (
    <Cover>
      <View style={[StyleSheet.absoluteFill, { transform: [{ scale: 1.1 }] }]}>
        <ImageWithFallback
          src={imageUrl || ""}
          placeholderMode="horizontal"
          className="w-full h-full"
          contentFit="cover"
        />
      </View>
      <Scrim to="t" from="rgba(0,0,0,0.9)" via="rgba(0,0,0,0.4)" end="rgba(0,0,0,0.2)" />
      <View className="flex-1 p-5 justify-between">
        <View className="flex-row justify-between items-start">
          <View className="px-3 py-1 bg-lime-500/90 rounded-full flex-row items-center gap-2">
            <Store size={12} color="#000" />
            <Text className="text-[9px] font-anton text-black uppercase tracking-widest">Restaurant</Text>
          </View>
          <View className="w-10 h-10 rounded-2xl bg-white/10 border border-white/20 items-center justify-center">
            <Quote size={20} color="rgba(255,255,255,0.5)" />
          </View>
        </View>
        <View>
          <Text className="text-[10px] font-anton text-lime-400 uppercase tracking-[4px] mb-1">Series / Review</Text>
          <Text numberOfLines={1} className="font-anton text-2xl leading-7 text-white uppercase">
            {name}
          </Text>
        </View>
      </View>
    </Cover>
  );
}

function DriverCover({ name, imageUrl, licensePlate }: Pick<ReviewCardProps, "name" | "imageUrl" | "licensePlate">) {
  return (
    <Cover>
      <View style={[StyleSheet.absoluteFill, { opacity: 0.6, transform: [{ scale: 1.1 }] }]}>
        <Image
          source={placeholderImages.horizontal}
          blurRadius={6}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      </View>
      <View className="absolute inset-0 bg-black/5" />
      <View className="flex-1 p-5 flex-row items-center gap-4">
        <View>
          <View className="w-20 h-20 rounded-full p-1 border border-white/20 overflow-hidden">
            <Scrim to="tr" from="rgba(132,204,22,0.5)" end="rgba(255,255,255,0.1)" />
            <View className="flex-1 rounded-full overflow-hidden bg-gray-900 items-center justify-center border border-white/5">
              {imageUrl ? (
                <ImageWithFallback
                  src={imageUrl}
                  placeholderMode="avatar"
                  containerClassName="w-full h-full"
                  className="w-full h-full"
                  contentFit="cover"
                />
              ) : (
                <User size={48} color="#4B5563" />
              )}
            </View>
          </View>
          <View className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-lime-500 border-4 border-black items-center justify-center">
            <ShieldCheck size={16} color="#000" />
          </View>
        </View>
        <View className="flex-1 min-w-0">
          <Text numberOfLines={1} className="font-anton text-2xl leading-7 text-white uppercase">
            {name || "EATZY PARTNER"}
          </Text>
          <View className="self-start mt-3 border border-lime-500/30 px-3 py-1 rounded-lg">
            <Text className="text-[10px] text-lime-500 font-anton uppercase tracking-[2px]">
              {licensePlate || "TR-0000"}
            </Text>
          </View>
        </View>
      </View>
    </Cover>
  );
}

function ReviewForm({ variant, rating, setRating, comment, setComment, onSubmit, isSubmitting }: ReviewCardProps) {
  const copy = COPY[variant];
  const [isFocused, setIsFocused] = useState(false);
  const isDisabled = isSubmitting || rating === 0;

  return (
    <>
      <View className="mb-4">
        <Text className="font-anton text-lg leading-6 text-black uppercase mb-2">{copy.question}</Text>
        <Text className="text-[11px] text-gray-400 font-medium italic">{copy.hint}</Text>
      </View>

      <View className="flex-row items-center justify-center gap-1 mb-4 p-3 bg-black/5 rounded-[28px]">
        {STARS.map((star) => {
          const isOn = star <= rating;
          return (
            <Pressable
              key={star}
              onPress={() => setRating(star)}
              accessibilityLabel={`${star}`}
              className="p-2 active:scale-90"
            >
              <MotiView
                animate={{ scale: isOn ? 1 : 0.94 }}
                transition={{ type: "spring", stiffness: 300, damping: 14, delay: isOn ? star * 25 : 0 }}
              >
                <Star
                  size={32}
                  strokeWidth={2}
                  color={isOn ? "#84CC16" : "#fff"}
                  fill={isOn ? "#84CC16" : "rgba(255,255,255,0.2)"}
                />
              </MotiView>
            </Pressable>
          );
        })}
      </View>

      <View className="mb-3">
        <FocusRing isFocused={isFocused} radius={28} />
        <View
          className="bg-white border-2 border-white rounded-[28px] min-h-[100px] overflow-hidden"
          style={{ boxShadow: "inset 0 0 20px rgba(0,0,0,0.09)" }}
        >
          <TextInput
            value={comment}
            onChangeText={setComment}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            multiline
            placeholder={copy.placeholder}
            placeholderTextColor="#D1D5DB"
            textAlignVertical="top"
            className="p-5 text-sm text-black min-h-[96px]"
          />
          {/* At the bottom: on a phone the web's top corner runs into the placeholder */}
          <Text className="absolute bottom-3 right-6 text-[10px] font-anton text-gray-200 uppercase">
            {copy.corner}
          </Text>
        </View>
      </View>

      <Pressable
        disabled={isDisabled}
        onPress={() => onSubmit(rating, comment)}
        className={`mt-auto h-14 rounded-[20px] flex-row items-center justify-center gap-3 active:scale-[0.98] ${isDisabled ? "bg-[#B0B0B0] opacity-20" : "bg-lime-500"}`}
        style={isDisabled ? undefined : { boxShadow: "0 25px 50px -12px rgba(132,204,22,0.2)" }}
      >
        <Send size={20} color="#000" />
        <Text className="text-sm text-black font-anton font-bold uppercase tracking-[2.8px]">
          {isSubmitting ? "Sending..." : "Submit review"}
        </Text>
      </Pressable>
    </>
  );
}

function SentReview({ variant, rating, comment }: ReviewCardProps) {
  const copy = COPY[variant];
  return (
    <View className="flex-1">
      <View className="flex-row items-center gap-3 mb-10">
        <View
          className="w-12 h-12 rounded-2xl bg-black items-center justify-center"
          style={{ boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}
        >
          <ShieldCheck size={24} color="#84CC16" />
        </View>
        <View>
          <Text className="text-[10px] font-anton text-gray-400 uppercase tracking-[3px]">Status</Text>
          <Text className="text-xs font-anton text-black uppercase tracking-widest">{copy.verified}</Text>
        </View>
      </View>

      <View className="mb-10 items-center">
        <Text className="text-[10px] font-anton text-gray-400 uppercase tracking-[4px] mb-2">{copy.level}</Text>
        <View className="flex-row items-center gap-4">
          <Text className="font-anton text-[60px] leading-[72px] text-black tracking-tighter">{rating}.0</Text>
          <View>
            <View className="flex-row gap-1.5 mb-1.5">
              {STARS.map((star) => (
                <Star
                  key={star}
                  size={16}
                  color={star <= rating ? "#84CC16" : "#E5E7EB"}
                  fill={star <= rating ? "#84CC16" : "transparent"}
                />
              ))}
            </View>
            <Text className="text-[10px] font-anton text-lime-600 uppercase tracking-widest">{copy.score}</Text>
          </View>
        </View>
      </View>

      <View className="flex-1 items-center justify-center px-4 py-4">
        <View className="absolute top-0 left-0" style={{ transform: [{ translateX: -4 }, { translateY: -16 }] }}>
          <Quote size={48} color="rgba(0,0,0,0.05)" />
        </View>
        <Text
          className="text-black text-base leading-[26px] text-center"
          style={{ fontFamily: "serif", fontStyle: "italic" }}
        >
          &quot;{comment || copy.noComment}&quot;
        </Text>
        <View
          className="absolute bottom-0 right-0"
          style={{ transform: [{ translateX: 4 }, { translateY: 16 }, { rotate: "180deg" }] }}
        >
          <Quote size={64} color="rgba(0,0,0,0.05)" />
        </View>
      </View>
    </View>
  );
}
