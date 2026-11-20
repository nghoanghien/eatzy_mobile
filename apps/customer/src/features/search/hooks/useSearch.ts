import { useState, useCallback, useEffect, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Restaurant, Dish, MenuCategory, RestaurantMagazine } from '@repo/types';
import { useSearchRestaurants } from './useSearchRestaurants';
import { useDeliveryLocationStore } from '@/store/deliveryLocationStore';
import { DEFAULT_LOCATION_HCMC } from '@repo/hooks';
import { mapMagazineToRestaurantWithMenu } from '../utils/mappers';

// ======== Types ========

export interface RestaurantWithMenu {
  restaurant: Restaurant;
  dishes: Dish[];
  menuCategories: MenuCategory[];
  layoutType: number; // 1-10 for different magazine layouts
  distance?: number;
  finalScore?: number;
}

export interface SearchFilters {
  minPrice: number;
  maxPrice: number;
  sort: string;
  category: string | null;
}

// ======== Main Hook ========

export function useSearch() {
  // Search state lives in the route params of the Home screen (mirrors the URL query on web)
  const searchParams = useLocalSearchParams<{
    q?: string;
    minPrice?: string;
    maxPrice?: string;
    sort?: string;
    category?: string;
  }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Local state
  // We remove localSearchQuery and hasSearched states because they conflict with the URL during router transitions.

  // Get delivery location from store (selected location or GPS fallback)
  const selectedLocation = useDeliveryLocationStore((state) => state.selectedLocation);
  const isLocationLoading = !selectedLocation;
  const locationCoords = selectedLocation
    ? { latitude: selectedLocation.latitude, longitude: selectedLocation.longitude }
    : DEFAULT_LOCATION_HCMC;

  // Parse filters from URL
  const filters = useMemo<SearchFilters>(() => ({
    minPrice: Number(searchParams.minPrice) || 0,
    maxPrice: Number(searchParams.maxPrice) || 500000,
    sort: searchParams.sort || 'recommended',
    category: searchParams.category || null,
  }), [searchParams.minPrice, searchParams.maxPrice, searchParams.sort, searchParams.category]);

  // Check if in search mode
  const isSearchMode = searchParams.q !== undefined || searchParams.category !== undefined;
  const currentQuery = searchParams.q || '';

  // ===== useInfiniteQuery via useSearchRestaurants =====
  const {
    restaurants: apiRestaurants,
    totalCount,
    isLoading: isApiLoading,
    isFetchingNextPage,
    isError: isApiError,
    hasNextPage,
    fetchNextPage,
    refetch: refetchApi,
  } = useSearchRestaurants(
    isSearchMode && locationCoords ? {
      latitude: locationCoords.latitude,
      longitude: locationCoords.longitude,
      search: currentQuery,
      typeId: filters.category ? Number(filters.category) : undefined,
      minPrice: filters.minPrice,
      maxPrice: filters.maxPrice,
    } : null,
    {
      enabled: isSearchMode && !isLocationLoading,
      showErrorNotification: true,
    }
  );

  // Convert API results to RestaurantWithMenu format
  const searchResults = useMemo<RestaurantWithMenu[]>(() => {
    if (!apiRestaurants.length) return [];
    return apiRestaurants.map((magazine, index) =>
      mapMagazineToRestaurantWithMenu(magazine, index, currentQuery)
    );
  }, [apiRestaurants]);

  // ===== Actions =====

  const performSearch = useCallback(async (query: string, newFilters?: Partial<SearchFilters>) => {
    const filtersToUse = newFilters ? { ...filters, ...newFilters } : filters;

    router.setParams({
      // Always set q to keep us in search mode, even if it's empty
      q: query.trim(),
      minPrice: filtersToUse.minPrice?.toString(),
      maxPrice: filtersToUse.maxPrice?.toString(),
      sort: filtersToUse.sort || undefined,
      category: filtersToUse.category ?? undefined,
    });
  }, [router, filters]);

  const clearSearch = useCallback(() => {
    router.setParams({
      q: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      sort: undefined,
      category: undefined,
    });
  }, [router]);

  const refresh = useCallback(async () => {
    await queryClient.resetQueries({ queryKey: ["restaurants", "nearby"] });
  }, [queryClient]);

  // ===== Return =====

  return {
    // State
    searchQuery: currentQuery,
    setSearchQuery: () => { }, // No-op for backwards compatibility
    searchResults,
    isSearching: isApiLoading,
    hasSearched: isSearchMode,
    isSearchMode,
    filters,

    // Pagination (from useInfiniteQuery)
    isLoadingMore: isFetchingNextPage,
    hasMore: hasNextPage ?? false,
    totalResults: totalCount || searchResults.length,

    // API specific
    isApiError,

    // Actions
    performSearch,
    clearSearch,
    loadMore: fetchNextPage,
    refetch: refetchApi,
    refresh,

    // Location
    userLocation: locationCoords,
    isLocationLoading,
  };
}
