import React from "react";
import { Text, View } from "react-native";
import { AlertTriangle, ChevronRight, MapPin, Pressable } from "@repo/ui";
import { GreenSheet } from "@/components/ui/GreenSheet";

interface DistanceWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  maxDistance: number;
  currentDistance: number;
  currentAddress?: string;
  onSelectLocation?: () => void;
}

/** Shown when the restaurant is farther than the system delivery radius. */
export default function DistanceWarningModal({
  isOpen,
  onClose,
  maxDistance,
  currentDistance,
  currentAddress,
  onSelectLocation,
}: DistanceWarningModalProps) {
  const shortAddress = currentAddress
    ?.split(",")
    .map((s) => s.trim())
    .filter((s) => !/^\d{5}$/.test(s))
    .slice(0, 3)
    .join(", ");

  return (
    <GreenSheet visible={isOpen} onClose={onClose} title="DISTANCE TOO FAR" badge="WARNING" subtitle="DELIVERY LIMIT">
      <View className="px-4 py-5 items-center">
        <View className="w-16 h-16 rounded-3xl bg-orange-50 items-center justify-center mb-6 border border-orange-100">
          <AlertTriangle size={32} color="#F97316" strokeWidth={2.5} />
        </View>

        <Text className="text-gray-500 text-[15px] font-medium leading-6 text-center">
          To ensure the best food experience and delivery quality, Eatzy limits the maximum delivery radius to{" "}
          <Text className="font-bold text-lg leading-6 text-[#154D1B]">{maxDistance}km</Text>.
        </Text>
        <Text className="mt-2 text-sm text-gray-500 font-medium text-center mb-8">
          Your current location at <Text className="text-[#1A1A1A] font-bold">&quot;{shortAddress}...&quot; </Text>
          is <Text className="font-bold text-orange-600 bg-orange-50">{currentDistance.toFixed(1)}km</Text> away.
        </Text>

        <View className="bg-[#E4F8D5] rounded-[28px] p-1 w-full">
          <Pressable
            onPress={onSelectLocation || onClose}
            className="h-[60px] bg-primary rounded-[24px] flex-row items-center justify-center gap-3 px-6 active:scale-[0.98]"
            style={{ boxShadow: "0 12px 30px rgba(0,0,0,0.1)" }}
          >
            <MapPin size={20} color="#154D1B" strokeWidth={2.5} />
            <Text className="text-xl font-anton font-black tracking-tight uppercase text-[#154D1B]">
              Choose another location
            </Text>
            <ChevronRight size={20} color="#154D1B" strokeWidth={3} />
          </Pressable>
        </View>

        <Pressable onPress={onClose} className="mt-6">
          <Text className="text-gray-400 font-bold text-sm tracking-widest uppercase">Maybe later</Text>
        </Pressable>
      </View>
    </GreenSheet>
  );
}
