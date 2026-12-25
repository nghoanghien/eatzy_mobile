import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Bike, MapPin, MotiView, Store, type LucideIcon } from "@repo/ui";

const PIN_SHADOW = "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)";

/** Round marker with a small tip; its bottom centre is the exact spot. */
function Pin({ icon: Icon, color }: { icon: LucideIcon; color: string }) {
  return (
    <View className="items-center">
      <View className="p-2 rounded-full border-2 border-white" style={{ backgroundColor: color, boxShadow: PIN_SHADOW }}>
        <Icon size={20} color="#fff" />
      </View>
      <Svg width={6} height={8}>
        <Path d="M0 0H6L3 8Z" fill={color} />
      </Svg>
    </View>
  );
}

export const StorePin = () => <Pin icon={Store} color="#A3E635" />;
export const DeliveryPin = () => <Pin icon={MapPin} color="#EF4444" />;

const styles = StyleSheet.create({
  ring: {
    position: "absolute",
    top: 18,
    left: 18,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: "rgba(59,130,246,0.4)",
  },
  driver: { backgroundColor: "#2563EB", boxShadow: PIN_SHADOW },
});

/** The driver, with the web's pulsing ring; its centre is the exact spot. */
export function DriverPin() {
  return (
    <View className="w-[72px] h-[72px] items-center justify-center">
      <MotiView
        from={{ scale: 1, opacity: 0.7 }}
        animate={{ scale: 2, opacity: 0 }}
        transition={{ type: "timing", duration: 2000, loop: true, repeatReverse: false }}
        style={styles.ring}
      />
      <View className="w-9 h-9 rounded-full border-2 border-white items-center justify-center" style={styles.driver}>
        <Bike size={20} color="#fff" />
      </View>
    </View>
  );
}
