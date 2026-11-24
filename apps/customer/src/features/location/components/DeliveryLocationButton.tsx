import React, { useEffect, useMemo, useState } from "react";
import { Text } from "react-native";
import { useUserLocation } from "@repo/hooks";
import { ChevronDown, Glass, MapPin, Pressable } from "@repo/ui";
import { useDeliveryLocationStore } from "@/store/deliveryLocationStore";
import { LOCATION_OVERLAY, SAVED_ADDRESSES_OVERLAY, useUIStore } from "@/store/uiStore";
import { DeliveryPicker } from "./DeliveryPicker";

interface DeliveryLocationButtonProps {
  /**
   * `compact`/`header`/`mini` render a trigger button.
   * `listener` renders only the modals (mounted once by the layout so any screen can open them via the UI store).
   */
  variant?: "compact" | "header" | "mini" | "listener";
  className?: string;
}

/** Manual selections expire after 1.5 hours and fall back to GPS (same rule as web). */
const MANUAL_SELECTION_TTL_MS = 1.5 * 60 * 60 * 1000;

/** Alone in following the store: neither the buttons nor the pages change when the picker opens. */
function StoreDeliveryPicker() {
  const isPickerOpen = useUIStore((s) => s.isLocationPickerOpen);
  const setPickerOpen = useUIStore((s) => s.setLocationPickerOpen);
  const isSavedOpen = useUIStore((s) => s.isSavedAddressesOpen);
  const setSavedOpen = useUIStore((s) => s.setSavedAddressesOpen);
  const location = useDeliveryLocationStore((s) => s.selectedLocation);
  const setLocation = useDeliveryLocationStore((s) => s.setSelectedLocation);
  return (
    <DeliveryPicker
      picker={{
        name: LOCATION_OVERLAY,
        isOpen: isPickerOpen,
        setIsOpen: setPickerOpen,
      }}
      saved={{
        name: SAVED_ADDRESSES_OVERLAY,
        isOpen: isSavedOpen,
        setIsOpen: setSavedOpen,
      }}
      prepareAfter={4000}
      location={location}
      address={location?.address}
      onSelect={setLocation}
    />
  );
}

function DeliveryLocationButton({ variant = "compact", className = "" }: DeliveryLocationButtonProps) {
  const setIsModalOpen = useUIStore((s) => s.setLocationPickerOpen);
  const [isInitializing, setIsInitializing] = useState(true);

  const selectedLocation = useDeliveryLocationStore((s) => s.selectedLocation);
  const { isLoading: isLocationLoading } = useUserLocation();

  // Expire stale manual selections once the GPS fix is known
  useEffect(() => {
    if (isLocationLoading) return;
    const { isManuallySelected, lastSelectedAt, clearSelectedLocation } = useDeliveryLocationStore.getState();
    const isExpired = lastSelectedAt && Date.now() - lastSelectedAt > MANUAL_SELECTION_TTL_MS;
    if (isManuallySelected && isExpired) clearSelectedLocation();
    setIsInitializing(false);
  }, [isLocationLoading]);

  // First 3 meaningful address segments, no postal codes
  const formattedAddress = useMemo(() => {
    if (!selectedLocation?.address) return "Identifying...";
    return selectedLocation.address
      .split(",")
      .map((s) => s.trim())
      .filter((s) => !/^\d+$/.test(s))
      .slice(0, 3)
      .join(", ");
  }, [selectedLocation?.address]);

  const isLoading = isInitializing || isLocationLoading;
  const displayName = isLoading ? "Loading..." : formattedAddress;

  const renderButton = () => {
    if (variant === "listener") return <StoreDeliveryPicker />;

    if (variant === "mini") {
      return (
        <Pressable
          onPress={() => setIsModalOpen(true)}
          className={`w-10 h-10 rounded-xl bg-lime-500/90 items-center justify-center active:scale-95 ${className}`}
        >
          <MapPin size={20} color="#fff" />
        </Pressable>
      );
    }

    if (variant === "header") {
      return (
        <Pressable
          onPress={() => setIsModalOpen(true)}
          className={`flex-row items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 border border-gray-200 active:scale-[0.98] ${className}`}
        >
          <MapPin size={16} color="#374151" />
          <Text numberOfLines={1} className="text-sm font-medium text-gray-900 max-w-[180px]">
            {displayName}
          </Text>
          <ChevronDown size={16} color="#6B7280" />
        </Pressable>
      );
    }

    return (
      <Pressable
        onPress={() => setIsModalOpen(true)}
        className={`self-start max-w-full active:scale-[0.98] ${className}`}
      >
        <Glass className="flex-row items-center gap-2 px-3 py-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 overflow-hidden">
          <MapPin size={16} color="#A3E635" />
          <Text numberOfLines={1} className="text-sm font-bold text-white flex-shrink">
            {displayName}
          </Text>
          <ChevronDown size={16} color="rgba(255,255,255,0.6)" />
        </Glass>
      </Pressable>
    );
  };

  return renderButton();
}

export default React.memo(DeliveryLocationButton);
