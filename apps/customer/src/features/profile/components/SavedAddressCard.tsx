import React from "react";
import { Pressable, Text, View } from "react-native";
import type { IAddress } from "@repo/types";
import { Briefcase, Edit3, Home, Map, MapPin, Trash2, type LucideIcon } from "@repo/ui";

export function getAddressIcon(label: string): LucideIcon {
  const l = label.toLowerCase();
  if (l.includes("home") || l.includes("nhà")) return Home;
  if (l.includes("work") || l.includes("office") || l.includes("công ty")) return Briefcase;
  return Map;
}

interface SavedAddressCardProps {
  address: IAddress;
  onPress?: () => void;
  onEdit: () => void;
  onDelete: () => void;
  isDeleting?: boolean;
}

/** Saved address row with label icon, address line and edit / delete actions. */
export default function SavedAddressCard({ address, onPress, onEdit, onDelete, isDeleting }: SavedAddressCardProps) {
  const Icon = getAddressIcon(address.label);
  return (
    <Pressable
      onPress={onPress}
      className="relative h-[120px] flex-row overflow-hidden rounded-[36px] bg-white active:scale-[0.98]"
      style={{ shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 25, elevation: 3 }}
    >
      <View className="relative w-28 h-full bg-slate-50 items-center justify-center border-r border-gray-100">
        <View className="absolute inset-0 bg-lime-50/30" />
        <Icon size={32} color="#65A30D" />
        <View className="absolute top-3 left-3 flex-row items-center gap-1 bg-white/95 pl-1 pr-2 py-0.5 rounded-full border border-lime-500/10">
          <View className="w-4 h-4 rounded-full bg-lime-500/10 items-center justify-center">
            <MapPin size={10} color="#65A30D" strokeWidth={3} />
          </View>
          <Text className="text-[8px] font-black font-anton uppercase text-lime-600">SAVED</Text>
        </View>
      </View>

      <View className="flex-1 p-3.5 pr-12 justify-between min-w-0">
        <View>
          <Text className="text-[8px] font-black uppercase tracking-widest text-gray-400 mb-1.5">Location</Text>
          <Text numberOfLines={1} className="font-bold text-[#1A1A1A] text-base tracking-tight">{address.label}</Text>
          <Text numberOfLines={3} className="text-[11px] text-gray-500 font-medium opacity-80 mt-1">
            {address.address_line || address.addressLine}
          </Text>
        </View>
      </View>

      <View className="absolute top-3 right-3 flex-row items-center gap-1.5">
        <Pressable onPress={onEdit} className="w-8 h-8 rounded-2xl bg-gray-50 items-center justify-center active:scale-90">
          <Edit3 size={14} color="#9CA3AF" strokeWidth={2.5} />
        </Pressable>
        <Pressable
          onPress={onDelete}
          disabled={isDeleting}
          className="w-8 h-8 rounded-2xl bg-red-50 items-center justify-center active:scale-90"
          style={{ opacity: isDeleting ? 0.5 : 1 }}
        >
          <Trash2 size={14} color="#EF4444" strokeWidth={2.5} />
        </Pressable>
      </View>
    </Pressable>
  );
}
