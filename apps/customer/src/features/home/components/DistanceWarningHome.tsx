import React, { useMemo } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { MotiView, MapPin, ChevronRight, Glass } from "@repo/ui";

interface DistanceWarningHomeProps {
  isOpen: boolean;
  distance: number | null;
  onClose: () => void;
  onChangeAddress: () => void;
}

/** Ultra-compact glass distance warning (same copy as web). */
export default function DistanceWarningHome({
  isOpen,
  distance,
  onClose,
  onChangeAddress,
}: DistanceWarningHomeProps) {
  const formattedDistance = useMemo(() => {
    if (distance === null) return "";
    if (distance < 2000) return `(cách ${Math.round(distance)}m)`;
    return `(cách ${(distance / 1000).toFixed(1)}km)`;
  }, [distance]);

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable className="flex-1 bg-black/60" onPress={onClose}>
        <View className="w-full pr-12 pl-3 pt-[15vh] items-start max-w-[360px]">
          <MotiView
            from={{ opacity: 0, scale: 0.98, translateY: 10 }}
            animate={{ opacity: 1, scale: 1, translateY: 0 }}
            className="w-full max-w-[320px]"
          >
            <Pressable>
              <Glass className="bg-white/10 backdrop-blur-3xl border border-white/20 rounded-[32px] p-4 gap-4 overflow-hidden">
                <Text className="text-white text-sm font-bold text-center px-2 leading-5">
                  Có vẻ địa chỉ này cách khá xa vị trí hiện tại của bạn {formattedDistance}.
                </Text>
                <Pressable
                  onPress={() => {
                    onChangeAddress();
                    onClose();
                  }}
                  className="flex-row items-center justify-center gap-2 px-6 py-2.5 bg-primary/70 border-2 border-white/10 rounded-full active:scale-95"
                >
                  <MapPin size={16} color="#fff" strokeWidth={2.5} />
                  <Text className="text-white/90 font-anton text-base uppercase">Thay đổi địa chỉ</Text>
                  <ChevronRight size={16} color="rgba(255,255,255,0.4)" strokeWidth={3} />
                </Pressable>
              </Glass>
            </Pressable>
          </MotiView>
        </View>
      </Pressable>
    </Modal>
  );
}
