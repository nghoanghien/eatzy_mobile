import React, { useMemo } from "react";
import { Text, View } from "react-native";
import { BlurredBackdrop } from "@repo/app-ui";
import { DeliveryLocationButton } from "@/features/location";
import { MotiView, MapPin, ChevronRight, Glass, Overlay, Pressable } from "@repo/ui";

interface DistanceWarningHomeProps {
  isOpen: boolean;
  distance: number | null;
  /** Of the pop-up, right below the address. */
  place: { top: number; left: number };
  /** Where the address is on the page. */
  address: { top: number; left: number; right?: number; width?: number; height?: number };
  onClose: () => void;
  onChangeAddress: () => void;
}

/** Ultra-compact glass distance warning (same copy as web). */
export default function DistanceWarningHome({
  isOpen,
  distance,
  place,
  address,
  onClose,
  onChangeAddress,
}: DistanceWarningHomeProps) {
  const formattedDistance = useMemo(() => {
    if (distance === null) return "";
    if (distance < 2000) return `(cách ${Math.round(distance)}m)`;
    return `(cách ${(distance / 1000).toFixed(1)}km)`;
  }, [distance]);

  return (
    <Overlay visible={isOpen} onRequestClose={onClose}>
      <View className="flex-1">
        <BlurredBackdrop shade="bg-black/50" onPress={onClose} />
        {/* The address that this is about stays in sight, in the place where it is on the page */}
        <View pointerEvents="box-none" className="absolute justify-center" style={address}>
          <Pressable
            onPress={() => {
              onChangeAddress();
              onClose();
            }}
            className="max-w-full self-start"
          >
            <View pointerEvents="none">
              <DeliveryLocationButton variant="compact" />
            </View>
          </Pressable>
        </View>
        <View className="items-start" style={{ marginTop: place.top, marginLeft: place.left, width: 320 }}>
          <MotiView
            from={{ opacity: 0, scale: 0.98, translateY: 10 }}
            animate={{ opacity: 1, scale: 1, translateY: 0 }}
            className="w-full max-w-[320px]"
          >
            <View>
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
            </View>
          </MotiView>
        </View>
      </View>
    </Overlay>
  );
}
