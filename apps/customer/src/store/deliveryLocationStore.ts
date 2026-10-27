import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { zustandStorage } from '@repo/store';

// ======== Types ========

export interface DeliveryLocation {
  latitude: number;
  longitude: number;
  address: string;
  placeName?: string;
}

interface DeliveryLocationState {
  // Current selected delivery location
  selectedLocation: DeliveryLocation | null;

  // Whether user has manually selected a location
  isManuallySelected: boolean;

  // Timestamp of the last manual selection
  lastSelectedAt: number | null;

  // Actions
  setSelectedLocation: (location: DeliveryLocation) => void;
  setAutoLocation: (location: DeliveryLocation) => void;
  clearSelectedLocation: () => void;
  updateAddress: (address: string, placeName?: string) => void;
}

// ======== Store ========

/**
 * Global store for delivery location
 * Used across Home, Search, Checkout pages
 * Persisted on the device so the location survives closing the app
 */
export const useDeliveryLocationStore = create<DeliveryLocationState>()(
  persist(
    (set) => ({
      selectedLocation: null,
      isManuallySelected: false,
      lastSelectedAt: null,

      setSelectedLocation: (location) =>
        set({
          selectedLocation: location,
          isManuallySelected: true,
          lastSelectedAt: Date.now(),
        }),

      setAutoLocation: (location) =>
        set({
          selectedLocation: location,
          isManuallySelected: false,
          lastSelectedAt: null,
        }),

      clearSelectedLocation: () =>
        set({
          selectedLocation: null,
          isManuallySelected: false,
          lastSelectedAt: null,
        }),

      updateAddress: (address, placeName) =>
        set((state) => ({
          selectedLocation: state.selectedLocation
            ? { ...state.selectedLocation, address, placeName }
            : null,
        })),
    }),
    {
      name: 'eatzy-delivery-location',
      storage: createJSONStorage(() => zustandStorage),
    }
  )
);

// ======== Selectors ========

export const selectDeliveryLocation = (state: DeliveryLocationState) => state.selectedLocation;
export const selectIsManuallySelected = (state: DeliveryLocationState) => state.isManuallySelected;
export const selectDeliveryAddress = (state: DeliveryLocationState) => state.selectedLocation?.address || '';
