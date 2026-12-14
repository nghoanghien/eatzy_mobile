import React from "react";
import { Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ChevronRight, LoadingSpinner, MapPin, Pressable, Store, type LucideIcon } from "@repo/ui";
import OrderMapView from "@/features/orders/components/OrderMapView";

type Point = { lat: number; lng: number };

interface CheckoutSidebarProps {
  restaurant?: {
    id?: number | string | null;
    name?: string;
    slug?: string | null;
    address?: string;
    latitude?: number | string | null;
    longitude?: number | string | null;
  } | null;
  address: string;
  destination?: Point;
  /** The map is heavy: it comes once the page stands still. */
  isMapShown: boolean;
  onAddressPress: () => void;
  /** The button that places the order. */
  children: React.ReactNode;
}

/** Right column of Checkout on a tablet: from where to where, and the button that places the order. */
export function CheckoutSidebar({
  restaurant,
  address,
  destination,
  isMapShown,
  onAddressPress,
  children,
}: CheckoutSidebarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const from =
    restaurant?.latitude && restaurant?.longitude
      ? { lat: Number(restaurant.latitude), lng: Number(restaurant.longitude) }
      : undefined;

  return (
    <View className="flex-1 gap-4" style={{ paddingBottom: insets.bottom + 20 }}>
      <View className="pt-3">
        <Text className="font-anton text-[28px] font-bold uppercase leading-[40px] text-[#1A1A1A]">Final step</Text>
        {restaurant?.name ? (
          <Pressable
            onPress={() => router.push(`/restaurants/${restaurant.slug || restaurant.id}`)}
            className="mt-1 max-w-full flex-row items-center gap-2 self-start rounded-full bg-lime-100 py-2 pl-3 pr-2 active:scale-95"
          >
            <Store size={15} color="#4D7C0F" strokeWidth={2.6} />
            <Text numberOfLines={1} className="shrink text-[13px] font-bold text-lime-800">
              {restaurant.name}
            </Text>
            <ChevronRight size={15} color="#4D7C0F" strokeWidth={2.6} />
          </Pressable>
        ) : null}
      </View>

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
        </View>
        <View className="p-5">
          <Stop icon={Store} label="Pick up from" title={restaurant?.name || "Restaurant"} note={restaurant?.address} />
          <View className="my-1 ml-[19px] h-5 w-0.5 rounded-full bg-gray-200" />
          <Pressable onPress={onAddressPress} className="active:opacity-70">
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
