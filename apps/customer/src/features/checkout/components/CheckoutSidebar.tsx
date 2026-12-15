import React from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LoadingSpinner, MapPin, Maximize2, Pressable, Store, type LucideIcon } from "@repo/ui";
import OrderMapView from "@/features/orders/components/OrderMapView";

type Point = { lat: number; lng: number };

interface CheckoutSidebarProps {
  restaurant?: {
    name?: string;
    address?: string;
    latitude?: number | string | null;
    longitude?: number | string | null;
  } | null;
  address: string;
  destination?: Point;
  /** The map is heavy: it comes once the page stands still. */
  isMapShown: boolean;
  /** Opens the map that fills the screen. */
  onPickLocation: () => void;
  /** The button that places the order. */
  children: React.ReactNode;
}

/** Right column of Checkout on a tablet: from where to where, and the button that places the order. */
export function CheckoutSidebar({
  restaurant,
  address,
  destination,
  isMapShown,
  onPickLocation,
  children,
}: CheckoutSidebarProps) {
  const insets = useSafeAreaInsets();
  const from =
    restaurant?.latitude && restaurant?.longitude
      ? { lat: Number(restaurant.latitude), lng: Number(restaurant.longitude) }
      : undefined;

  return (
    <View className="flex-1 gap-4 pt-3" style={{ paddingBottom: insets.bottom + 20 }}>
      <View
        className="flex-1 overflow-hidden rounded-[36px] border border-gray-100/50 bg-white"
        style={{ boxShadow: "0 4px 20px rgba(0,0,0,0.04)" }}
      >
        <View className="flex-1 bg-gray-100">
          {isMapShown && from && destination ? (
            <OrderMapView restaurantLocation={from} deliveryLocation={destination} orderStatus="PENDING" isBare />
          ) : (
            <View className="flex-1 items-center justify-center">
              {isMapShown ? <MapPin size={28} color="#9CA3AF" /> : <LoadingSpinner size={28} color="#9CA3AF" />}
            </View>
          )}
          <Pressable
            onPress={onPickLocation}
            accessibilityLabel="Choose the location on a large map"
            className="absolute left-4 top-4 h-11 w-11 items-center justify-center rounded-2xl bg-white/90 active:scale-90"
            style={{ boxShadow: "0 4px 12px rgba(0,0,0,0.12)" }}
          >
            <Maximize2 size={18} color="#374151" strokeWidth={2.4} />
          </Pressable>
        </View>
        <View className="p-5">
          <Stop icon={Store} label="Pick up from" title={restaurant?.name || "Restaurant"} note={restaurant?.address} />
          <View className="my-1 ml-[19px] h-5 w-0.5 rounded-full bg-gray-200" />
          <Pressable onPress={onPickLocation} className="active:opacity-70">
            <Stop icon={MapPin} label="Deliver to" title={address || "Choose your delivery address"} isMain />
          </Pressable>
        </View>
      </View>
      {children}
    </View>
  );
}

interface StopProps {
  icon: LucideIcon;
  label: string;
  title: string;
  note?: string;
  isMain?: boolean;
}

function Stop({ icon: Icon, label, title, note, isMain = false }: StopProps) {
  return (
    <View className="flex-row items-center gap-3">
      <View className={`h-10 w-10 items-center justify-center rounded-2xl ${isMain ? "bg-lime-100" : "bg-gray-100"}`}>
        <Icon size={18} color={isMain ? "#65A30D" : "#4B5563"} strokeWidth={2.4} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="text-[10px] font-bold uppercase tracking-wider text-gray-400">{label}</Text>
        <Text numberOfLines={2} className="text-sm font-bold leading-[19px] text-[#1A1A1A]">
          {title}
        </Text>
        {note ? (
          <Text numberOfLines={1} className="text-xs font-medium text-gray-400">
            {note}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
