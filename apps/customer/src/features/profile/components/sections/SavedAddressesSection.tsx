import React, { useState } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { IAddress } from "@repo/types";
import { MapPin, MotiView, Plus, useSwipeConfirmation, Pressable } from "@repo/ui";
import { SavedAddressesShimmer } from "@/components/shimmer";
import { Columns, EmptyState, ProfileSubPage, type SubPageShell } from "@repo/app-ui";
import { EndOfList } from "@/components/ui/EndOfList";
import { useCustomerAddresses } from "../../hooks/useCustomerAddresses";
import AddressFormModal from "../modals/AddressFormModal";
import SavedAddressCard from "../SavedAddressCard";

/** From here on it says where it ends. */
export const LONG_LIST = 4;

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

  const add = (
    <Pressable
      onPress={() => openForm(null)}
      className={`bg-[#1A1A1A] rounded-[24px] flex-row items-center justify-center gap-3 active:scale-95 ${shell.isPanel ? "h-12 px-6" : "h-[52px]"}`}
      style={{ boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1), 0 8px 10px -6px rgba(0,0,0,0.1)" }}
    >
      <Plus size={18} color="#fff" strokeWidth={3} />
      <Text className="text-white font-bold text-sm">Add New Address</Text>
    </Pressable>
  );
  const footer = shell.isPanel ? null : (
    <View className="bg-white p-4 border-t border-gray-100" style={{ paddingBottom: 16 + insets.bottom }}>
      {add}
    </View>
  );

  return (
    <ProfileSubPage {...shell} footer={footer} actions={shell.isPanel ? add : null}>
      <MotiView
        from={{ opacity: 0, translateY: 20 }}
        animate={{ opacity: 1, translateY: 0 }}
        transition={{ type: "timing", duration: 300 }}
        className="gap-2"
      >
        {isLoading ? (
          <SavedAddressesShimmer />
        ) : addresses.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No addresses yet"
            description="Add your delivery address to order faster!"
            className="py-12"
          />
        ) : (
          <Columns least={320} stackGap={8}>
            {addresses.map((addr, n) => (
              <SavedAddressCard
                key={addr.id ?? n}
                address={addr}
                onPress={() => openForm(addr)}
                onDelete={() => handleDelete(addr)}
                isDeleting={isDeleting}
              />
            ))}
          </Columns>
        )}
        {!isLoading && addresses.length >= LONG_LIST ? <EndOfList className="py-6" /> : null}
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
