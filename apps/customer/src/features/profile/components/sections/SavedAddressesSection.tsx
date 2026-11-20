import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { IAddress } from "@repo/types";
import { MapPin, Plus, useSwipeConfirmation } from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import { useCustomerAddresses } from "../../hooks/useCustomerAddresses";
import AddressFormModal from "../modals/AddressFormModal";
import SavedAddressCard from "../SavedAddressCard";

/** Profile → Saved Addresses: manage the customer's delivery locations. */
export default function SavedAddressesSection() {
  const { addresses, isLoading, createAddress, updateAddress, deleteAddress, isCreating, isUpdating, isDeleting } =
    useCustomerAddresses();
  const { confirm } = useSwipeConfirmation();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<IAddress | null>(null);

  const openForm = (addr: IAddress | null) => {
    setEditing(addr);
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
    if (editing) updateAddress(data, options);
    else createAddress(data, options);
  };

  return (
    <View className="gap-3">
      {isLoading ? (
        [0, 1, 2].map((i) => <View key={i} className="h-[120px] rounded-[36px] bg-gray-200/60" />)
      ) : addresses.length === 0 ? (
        <EmptyState icon={MapPin} title="No addresses yet" description="Add your delivery address to order faster!" className="py-12" />
      ) : (
        addresses.map((addr, i) => (
          <SavedAddressCard
            key={addr.id ?? i}
            address={addr}
            onEdit={() => openForm(addr)}
            onDelete={() => handleDelete(addr)}
            isDeleting={isDeleting}
          />
        ))
      )}

      <Pressable onPress={() => openForm(null)} className="h-12 bg-[#1A1A1A] rounded-[20px] flex-row items-center justify-center gap-3 mt-2 active:scale-[0.98]">
        <Plus size={18} color="#fff" strokeWidth={3} />
        <Text className="text-white font-bold text-sm">Add New Address</Text>
      </Pressable>

      <AddressFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onConfirm={handleSubmit}
        initialData={editing}
        isProcessing={isCreating || isUpdating}
      />
    </View>
  );
}
