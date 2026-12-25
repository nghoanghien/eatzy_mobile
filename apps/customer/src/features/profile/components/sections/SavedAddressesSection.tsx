import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { IAddress } from "@repo/types";
import { MapPin, MotiView, Plus, useSwipeConfirmation } from "@repo/ui";
import { EmptyState } from "@/components/ui/EmptyState";
import { useCustomerAddresses } from "../../hooks/useCustomerAddresses";
import AddressFormModal from "../modals/AddressFormModal";
import { ProfileSubPage, type SubPageShell } from "../ProfileSubPage";
import SavedAddressCard from "../SavedAddressCard";

/** Profile → Saved Addresses: manage the customer's delivery locations. */
export default function SavedAddressesSection({ shell }: { shell: SubPageShell }) {
  const insets = useSafeAreaInsets();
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

  const footer = (
    <View className="bg-white p-4 border-t border-gray-100" style={{ paddingBottom: 16 + insets.bottom }}>
      <Pressable
        onPress={() => openForm(null)}
        className="h-[52px] bg-[#1A1A1A] rounded-[24px] flex-row items-center justify-center gap-3 active:scale-95"
        style={{ boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)" }}
      >
        <Plus size={18} color="#fff" strokeWidth={3} />
        <Text className="text-white font-bold text-sm">Add New Address</Text>
      </Pressable>
    </View>
  );

  return (
    <ProfileSubPage {...shell} footer={footer}>
      <MotiView
        from={{ opacity: 0, translateY: 20 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: "timing", duration: 300 }}
        className="gap-2"
      >
        {isLoading ? (
          [0, 1, 2].map((n) => <View key={n} className="h-[120px] rounded-[36px] bg-gray-200/60" />)
        ) : addresses.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No addresses yet"
            description="Add your delivery address to order faster!"
            className="py-12"
          />
        ) : (
          addresses.map((addr, n) => (
            <SavedAddressCard
              key={addr.id ?? n}
              address={addr}
              onPress={() => openForm(addr)}
              onDelete={() => handleDelete(addr)}
              isDeleting={isDeleting}
            />
          ))
        )}
      </MotiView>

      <AddressFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onConfirm={handleSubmit}
        initialData={editing}
        isProcessing={isCreating || isUpdating}
      />
    </ProfileSubPage>
  );
}
