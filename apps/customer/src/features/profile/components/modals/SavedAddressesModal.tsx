import React, { useState } from "react";
import { ScrollView, Text, View } from "react-native";
import type { IAddress } from "@repo/types";
import { MapPin, MotiView, Plus, X, useSwipeConfirmation, Pressable } from "@repo/ui";
import { AppModal, EmptyState, FirstOpen } from "@repo/app-ui";
import { SavedAddressesShimmer } from "@/components/shimmer";
import { EndOfList } from "@/components/ui/EndOfList";
import { LONG_LIST } from "../sections/SavedAddressesSection";
import { useCustomerAddresses } from "../../hooks/useCustomerAddresses";
import AddressFormModal from "./AddressFormModal";
import SavedAddressCard from "../SavedAddressCard";

interface SavedAddressesModalProps {
  isOpen: boolean;
  /** For `tellOverlay`, so that the sheet moves at the tap. */
  name?: string;
  /** Build it before it is opened. */
  keepMounted?: boolean;
  onClose: () => void;
  onSelect?: (address: IAddress) => void;
}

export default function SavedAddressesModal({
  isOpen,
  name,
  keepMounted,
  onClose,
  onSelect,
}: SavedAddressesModalProps) {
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
      <AppModal visible={isOpen} name={name} keepMounted={keepMounted} onClose={onClose} height="85%">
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
        <FirstOpen>
          <ScrollView className="flex-1" contentContainerStyle={{ padding: 16, gap: 8 }}>
            {isLoading ? (
              <SavedAddressesShimmer count={4} />
            ) : addresses.length === 0 ? (
              <EmptyState
                icon={MapPin}
                title="No addresses yet"
                description="Add your delivery address to order faster!"
                className="py-12"
              />
            ) : (
              addresses.map((addr, index) => (
                <MotiView
                  key={addr.id ?? index}
                  from={{ opacity: 0, translateY: 10 }}
                  animate={{ opacity: 1, translateY: 0 }}
                  transition={{ delay: index * 40 }}
                >
                  <SavedAddressCard
                    address={addr}
                    onPress={() => onSelect?.(addr)}
                    onEdit={() => openEdit(addr)}
                    onDelete={() => handleDelete(addr)}
                    isDeleting={isDeleting}
                  />
                </MotiView>
              ))
            )}
            {!isLoading && addresses.length >= LONG_LIST ? <EndOfList className="py-6" /> : null}
          </ScrollView>
        </FirstOpen>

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
