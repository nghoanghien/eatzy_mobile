import React, { useEffect, useRef, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";
import { Bike, Mapbox, MapPin, Store, type LngLat, type LucideIcon } from "@repo/ui";
import { LoopView } from "../ui/LoopView";

const PIN_SHADOW = "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)";

/** Round marker with a small tip; its bottom centre is the exact spot. */
function Pin({ icon: Icon, color }: { icon: LucideIcon; color: string }) {
  return (
    <View className="items-center">
      <View
        className="p-2 rounded-full border-2 border-white"
        style={{ backgroundColor: color, boxShadow: PIN_SHADOW }}
      >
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
      <LoopView from={{ scale: 1, opacity: 0.7 }} to={{ scale: 2, opacity: 0 }} duration={2000} style={styles.ring} />
      <View className="w-9 h-9 rounded-full border-2 border-white items-center justify-center" style={styles.driver}>
        <Bike size={20} color="#fff" />
      </View>
    </View>
  );
}

interface MapPinProps {
  id: string;
  at: LngLat;
  /** The part of the picture that lies on the spot. */
  anchor: { x: number; y: number };
  children: ReactNode;
}

/**
 * A picture inside the map, drawn in the same frame as the streets below it. A view on top of the map (`MarkerView`)
 * always came a little later, and seemed to swim while the map was dragged.
 */
function MapPicture({ id, at, anchor, children }: MapPinProps) {
  const picture = useRef<{ refresh: () => void } | null>(null);
  // The first one can be taken before what is in it has got its place
  useEffect(() => {
    const timers = [100, 600].map((ms) => setTimeout(() => picture.current?.refresh(), ms));
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <Mapbox.PointAnnotation ref={picture} id={id} coordinate={at} anchor={anchor}>
      {/* Android leaves out a view that does nothing by itself */}
      <View collapsable={false}>{children}</View>
    </Mapbox.PointAnnotation>
  );
}

/** What a `boxShadow` would be, which cannot be drawn into a picture. */
const Shade = ({ size }: { size: number }) => (
  <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
    <Defs>
      <RadialGradient id="shade" cx="50%" cy="50%" r="50%">
        <Stop offset="0.6" stopColor="#000000" stopOpacity={0.28} />
        <Stop offset="1" stopColor="#000000" stopOpacity={0} />
      </RadialGradient>
    </Defs>
    <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#shade)" />
  </Svg>
);

const SPOT = { width: 56, height: 58 };
const TIP = { x: 0.5, y: 52 / 58 };

function SpotPicture({ id, at, icon: Icon, color }: { id: string; at: LngLat; icon: LucideIcon; color: string }) {
  return (
    <MapPicture id={id} at={at} anchor={TIP}>
      <View style={SPOT} className="items-center">
        <Shade size={56} />
        <View
          className="h-10 w-10 items-center justify-center rounded-full border-2 border-white"
          style={{ marginTop: 5, backgroundColor: color }}
        >
          <Icon size={20} color="#fff" />
        </View>
        <Svg width={6} height={8}>
          <Path d="M0 0H6L3 8Z" fill={color} />
        </Svg>
      </View>
    </MapPicture>
  );
}

export const StoreSpot = ({ at }: { at: LngLat }) => (
  <SpotPicture id="order-store" at={at} icon={Store} color="#A3E635" />
);
export const DeliverySpot = ({ at }: { at: LngLat }) => (
  <SpotPicture id="order-delivery-spot" at={at} icon={MapPin} color="#EF4444" />
);

const MIDDLE = { x: 0.5, y: 0.5 };

/** The driver, in a still halo: one that pulses would have the whole map drawn over and over. */
export const DriverSpot = ({ at }: { at: LngLat }) => (
  <MapPicture id="order-driver" at={at} anchor={MIDDLE}>
    <View className="h-[72px] w-[72px] items-center justify-center">
      <View className="absolute h-16 w-16 rounded-full border-2 border-blue-500/30 bg-blue-500/15" />
      <View className="h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-blue-600">
        <Bike size={20} color="#fff" />
      </View>
    </View>
  </MapPicture>
);
