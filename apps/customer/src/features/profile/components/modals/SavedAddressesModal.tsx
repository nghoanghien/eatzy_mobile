import React, { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import type { IAddress } from "@repo/types";
import {
  Briefcase,
  Edit3,
  Home,
  Map,
  MapPin,
  MotiView,
  Plus,
  Trash2,
  X,
  useSwipeConfirmation,
  type LucideIcon,
} from "@repo/ui";
import { AppModal } from "@/components/ui/AppModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { useCustomerAddresses } from "../../hooks/useCustomerAddresses";
import AddressFormModal from "./AddressFormModal";

interface SavedAddressesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect?: (address: IAddress) => void;
}

function getIcon(label: string): LucideIcon {
  const l = label.toLowerCase();
  if (l.includes("home") || l.includes("nhà")) return Home;
  if (l.includes("work") || l.includes("office") || l.includes("công ty")) return Briefcase;
  return Map;
}

export default function SavedAddressesModal({ isOpen, onClose, onSelect }: SavedAddressesModalProps) {
  const { addresses, isLoading, createAddress, updateAddress, deleteAddress, isCreating, isUpdating, isDeleting } =
    useCustomerAddresses();
  const { confirm } = useSwipeConfirmation();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<IAddress | null>(null);

  const openAdd = () => {
    setEditingAddress(null);
    setIsFormOpen(true);
  };

  const openEdit = (addr: IAddress) => {
    setEditingAddress(addr);
    setIsFormOpen(true);
  };

  const handleDelete = (addr: IAddress) => {
    if (!addr.id) return;
    confirm({
      title: "Delete Address",
      description: `Are you sure you want to delete "${addr.label}"? This action cannot be undone.`,
      confirmText: "Swipe to delete",
      type: "danger",
      onConfirm: async () => {
        deleteAddress(addr.id!);
      },
    });
  };

  const handleSubmit = (data: IAddress) => {
    const options = { onSuccess: () => setIsFormOpen(false) };
    if (editingAddress) updateAddress(data, options);
    else createAddress(data, options);
  };

  return (
    <>
      <AppModal visible={isOpen} onClose={onClose} height="85%">
        {/* Header */}
        <View className="bg-white px-6 py-6 border-b border-gray-100 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-2xl font-anton font-bold text-[#1A1A1A] uppercase leading-7">Saved Addresses</Text>
            <Text className="text-xs font-medium text-gray-500 mt-0.5">Choose from your list of saved addresses</Text>
          </View>
          <Pressable onPress={onClose} className="w-10 h-10 rounded-full bg-gray-100 items-center justify-center">
            <X size={20} color="#4B5563" />
          </Pressable>
        </View>

        {/* List */}
        <ScrollView className="flex-1" contentContainerStyle={{ padding: 16, gap: 8 }}>
          {isLoading ? (
            [0, 1, 2, 3].map((i) => <View key={i} className="h-[120px] rounded-[36px] bg-gray-200/60" />)
          ) : addresses.length === 0 ? (
            <EmptyState
              icon={MapPin}
              title="No addresses yet"
              description="Add your delivery address to order faster!"
              className="py-12"
            />
          ) : (
            addresses.map((addr, index) => {
              const Icon = getIcon(addr.label);
              return (
                <MotiView
                  key={addr.id ?? index}
                  from={{ opacity: 0, translateY: 10 }}
                  animate={{ opacity: 1, translateY: 0 }}
                  transition={{ delay: index * 40 }}
                >
                  <Pressable
                    onPress={() => onSelect?.(addr)}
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
                        <Text numberOfLines={1} className="font-bold text-[#1A1A1A] text-base tracking-tight">{addr.label}</Text>
                        <Text numberOfLines={3} className="text-[11px] text-gray-500 font-medium opacity-80 mt-1">
                          {addr.address_line || addr.addressLine}
                        </Text>
                      </View>
                    </View>

                    <View className="absolute top-3 right-3 flex-row items-center gap-1.5">
                      <Pressable
                        onPress={() => openEdit(addr)}
                        className="w-8 h-8 rounded-2xl bg-gray-50 items-center justify-center active:scale-90"
                      >
                        <Edit3 size={14} color="#9CA3AF" strokeWidth={2.5} />
                      </Pressable>
                      <Pressable
                        onPress={() => handleDelete(addr)}
                        disabled={isDeleting}
                        className="w-8 h-8 rounded-2xl bg-red-50 items-center justify-center active:scale-90"
                      >
                        <Trash2 size={14} color="#EF4444" strokeWidth={2.5} />
                      </Pressable>
                    </View>
                  </Pressable>
                </MotiView>
              );
            })
          )}
        </ScrollView>

        {/* Sticky add button */}
        <View className="bg-white p-4 border-t border-gray-100">
          <Pressable
            onPress={openAdd}
            className="h-12 bg-[#1A1A1A] rounded-[20px] flex-row items-center justify-center gap-3 active:scale-[0.98]"
          >
            <Plus size={18} color="#fff" strokeWidth={3} />
            <Text className="text-white font-bold text-sm">Add New Address</Text>
          </Pressable>
        </View>
      </AppModal>

      <AddressFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onConfirm={handleSubmit}
        initialData={editingAddress}
        isProcessing={isCreating || isUpdating}
      />
    </>
  );
}
