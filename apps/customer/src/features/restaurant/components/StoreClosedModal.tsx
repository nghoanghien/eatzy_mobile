import React from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ArrowLeft, Overlay, OverlayBackdrop, OverlayPanel, X, Pressable } from "@repo/ui";

interface StoreClosedModalProps {
  isOpen: boolean;
  /** From `useOverlayState`, so that the sheet moves at the tap. */
  name?: string;
  onClose: () => void;
  restaurantName: string;
}

export default function StoreClosedModal({ isOpen, name, onClose, restaurantName }: StoreClosedModalProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <Overlay visible={isOpen} name={name} animationType="panel" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <OverlayBackdrop className="bg-black/50" onPress={onClose} />
        <OverlayPanel
          stiffness={120}
          className="bg-white rounded-t-[40px] overflow-hidden"
          style={{ paddingBottom: insets.bottom }}
        >
          <View className="flex-row items-center justify-between px-6 py-6 pb-5 bg-[#E4F8D5] rounded-[40px]">
            <View className="gap-1.5">
              <Text className="text-2xl font-anton font-bold uppercase text-[#154D1B]">STORE CLOSED</Text>
              <View className="flex-row items-center gap-2 mt-0.5">
                <View className="px-2 py-1 bg-[#154D1B] rounded-xl">
                  <Text className="text-[10px] font-black font-anton text-white uppercase tracking-widest">CLOSED</Text>
                </View>
                <Text className="text-[10px] text-[#154D1B]/50 font-bold uppercase tracking-widest">
                  • STORE STATUS
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              className="w-10 h-10 rounded-full bg-white items-center justify-center active:scale-95"
            >
              <X size={20} color="#154D1B" strokeWidth={3} />
            </Pressable>
          </View>

          <View className="px-6 py-8 pb-6 items-center">
            <View className="mb-8 gap-3 items-center">
              <Text className="text-[#1A1A1A] font-anton font-bold text-xl uppercase text-center">
                {restaurantName}
              </Text>
              <Text className="text-gray-500 text-[15px] font-medium leading-6 text-center px-2">
                The restaurant is currently <Text className="font-bold text-red-500 uppercase">closed</Text>.{"\n"}
                Good food needs time to prepare carefully, please come back later or choose another restaurant!
              </Text>
            </View>

            <View className="bg-[#E4F8D5] rounded-[32px] p-1.5 w-full">
              <Pressable
                onPress={() => router.back()}
                className="h-[64px] bg-primary rounded-[28px] flex-row items-center justify-center gap-3 active:scale-[0.98]"
              >
                <ArrowLeft size={22} color="#154D1B" strokeWidth={3} />
                <Text className="text-xl font-anton font-black uppercase text-[#154D1B]">Go Back</Text>
              </Pressable>
            </View>
          </View>
        </OverlayPanel>
      </View>
    </Overlay>
  );
}
