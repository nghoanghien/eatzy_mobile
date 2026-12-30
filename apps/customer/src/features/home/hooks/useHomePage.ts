import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { infiniteQueryOptions, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { restaurantApi } from '@repo/api';
import { queueBuild, type QueuedBuild } from '@repo/app-ui';
import type { RestaurantCategory, RestaurantMagazine } from '@repo/types';
import { useDeliveryLocationStore } from '@/store/deliveryLocationStore';
import { DEFAULT_LOCATION_HCMC } from '@repo/hooks';
import { mapMagazineToRestaurantWithMenu } from '@/features/search/utils/mappers';
import { useRestaurantTypes } from '@/features/restaurant/hooks/useRestaurantTypes';

/** The photo that the admins gave the category; else one that comes with the app. */
const backgroundOf = (category?: RestaurantCategory) => {
  if (category?.image) return category.image;
  const backgrounds: Record<string, string> = {
    'pho': 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=1200&q=75',
    'sushi': 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=1200&q=75',
    'barbecue': 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1200&q=75',
    'burger': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=1200&q=75',
    'pasta': 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=1200&q=75',
    'breakfast': 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?w=1200&q=75',
  };
  return backgrounds[category?.slug ?? ''] || 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1200&q=75';
};

const PAGE_SIZE = 10;
/** So many categories at both sides of the one that is shown are loaded ahead, once it has been there for a while. */
const AHEAD = 4;
const AHEAD_MS = 600;
/** The pages of the tabs and what opens at a tap get their turn in between. */
const AHEAD_STEP_MS = 700;
/** Their photos that are in sight first. */
const PHOTOS = 3;

const restaurantsOf = (categoryId: string | number | undefined, latitude: number, longitude: number) =>
  infiniteQueryOptions({
    queryKey: ['restaurants', 'by-category', categoryId, latitude, longitude],
    queryFn: async ({ pageParam }) => {
      if (categoryId === undefined) return { result: [], meta: { page: 1, pages: 1, total: 0 } };

      const res = await restaurantApi.getNearbyRestaurants({
        latitude,
        longitude,
        typeId: Number(categoryId), // Filter by category
        page: pageParam,
        size: PAGE_SIZE,
      });

      if (res.statusCode === 200 && res.data) {
        return {
          result: res.data.result || [],
          meta: res.data.meta || { page: pageParam, pages: 1, total: 0 },
        };
      }
      return { result: [], meta: { page: pageParam, pages: 1, total: 0 } };
    },
    getNextPageParam: (lastPage) => {
      if (lastPage.meta.page < lastPage.meta.pages) {
        return lastPage.meta.page + 1;
      }
      return undefined;
    },
    initialPageParam: 1,
  });

export function useHomePage() {
  const queryClient = useQueryClient();
  const [activeCategoryIndex, setActiveCategoryIndex] = useState(0);
  const [activeRestaurantIndex, setActiveRestaurantIndex] = useState(0);
  const [filter, setFilter] = useState('All recipes');

  // 1. Get Categories
  const {
    data: categoriesData,
    isLoading: isCategoriesLoading,
    isError: isCategoriesError,
    refetch: refetchCategories
  } = useRestaurantTypes();

  const categories = categoriesData || [];
  const activeCategory = categories[activeCategoryIndex];

  // 2. Get Delivery Location from store (selected location or GPS fallback)
  const selectedLocation = useDeliveryLocationStore((state) => state.selectedLocation);
  const locationCoords = selectedLocation
    ? { latitude: selectedLocation.latitude, longitude: selectedLocation.longitude }
    : DEFAULT_LOCATION_HCMC;

  // 3. Get Restaurants for Active Category with Infinite Scroll
  const {
    data: restaurantsPages,
    isLoading: isRestaurantsLoading,
    isSuccess: hasRestaurants,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteQuery({
    ...restaurantsOf(activeCategory?.id, locationCoords.latitude, locationCoords.longitude),
    enabled: !!activeCategory,
  });

  // Flatten all pages into single array
  const allRestaurantMagazines = useMemo(() => {
    if (!restaurantsPages) return [];
    return restaurantsPages.pages.flatMap(page => page.result);
  }, [restaurantsPages]);

  // Create a stable random seed for this session/mount
  const sessionSeed = useMemo(() => Math.floor(Math.random() * 1000000), []);

  // Map to Restaurant type for slider
  const mappedRestaurants = useMemo(() => {
    return allRestaurantMagazines.map((magazine, index) =>
      mapMagazineToRestaurantWithMenu(
        magazine as RestaurantMagazine,
        index,
        `${sessionSeed}-${activeCategory?.id || 'home'}`
      ).restaurant
    );
  }, [allRestaurantMagazines, sessionSeed, activeCategory?.id]);

  const restaurantsInCategory = mappedRestaurants;
  const activeRestaurant = restaurantsInCategory[activeRestaurantIndex];

  const backgroundImage = backgroundOf(activeCategory);

  const { latitude, longitude } = locationCoords;
  const loadedAhead = useRef(new Set<string>());
  useEffect(() => {
    const amount = categoriesData?.length ?? 0;
    if (!hasRestaurants || amount < 2) return;
    const optionsOf = (index: number) => restaurantsOf(categoriesData![index]!.id, latitude, longitude);
    const load = async (index: number) => {
      const options = optionsOf(index);
      await queryClient.prefetchInfiniteQuery(options);
      const first = queryClient.getQueryData(options.queryKey)?.pages[0]?.result.slice(0, PHOTOS) ?? [];
      const photos = first.flatMap(({ coverImageUrl, avatarUrl }) => coverImageUrl || avatarUrl || []);
      void Image.prefetch([backgroundOf(categoriesData![index]), ...photos], "memory-disk");
      if (first.length > 0) loadedAhead.current.add(JSON.stringify(options.queryKey));
    };
    // The nearest first, and one after the other: the page that is shown comes before them
    const steps = Array.from({ length: Math.min(AHEAD, Math.floor(amount / 2)) }, (_, i) => i + 1);
    const nearest = steps.flatMap((step) => [activeCategoryIndex + step, activeCategoryIndex - step + amount]);
    const missing = [...new Set(nearest.map((index) => index % amount))].filter(
      (index) => !loadedAhead.current.has(JSON.stringify(optionsOf(index).queryKey)),
    );
    const loads = missing.map((index, at) => {
      const build: QueuedBuild = queueBuild({
        delay: AHEAD_MS + at * AHEAD_STEP_MS,
        isNear: () => true,
        start: () => void load(index).finally(() => build.done()),
      });
      return build;
    });
    return () => loads.forEach((build) => build.giveUp());
  }, [activeCategoryIndex, categoriesData, hasRestaurants, latitude, longitude, queryClient]);

  /** At the tap, before the page turns to it. `true` when its restaurants are there already. */
  const prepareCategory = useCallback(
    (index: number) => {
      const options = restaurantsOf(categoriesData?.[index]?.id, latitude, longitude);
      void queryClient.prefetchInfiniteQuery(options);
      return queryClient.getQueryData(options.queryKey) !== undefined;
    },
    [categoriesData, latitude, longitude, queryClient],
  );

  const handleCategoryChange = useCallback((index: number) => {
    if (index >= 0 && index < categories.length) {
      setActiveCategoryIndex(index);
      setActiveRestaurantIndex(0);
    }
  }, [categories.length]);

  // Load more restaurants when approaching end of list
  const handleRestaurantChange = useCallback((index: number) => {
    if (index >= 0 && index < restaurantsInCategory.length) {
      setActiveRestaurantIndex(index);

      // Trigger load more when reaching near the end (within last 3 items)
      if (index >= restaurantsInCategory.length - 3 && hasNextPage && !isFetchingNextPage) {
        fetchNextPage();
      }
    }
  }, [restaurantsInCategory.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleFilterChange = useCallback((newFilter: string) => {
    setFilter(newFilter);
  }, []);

  // Navigation methods
  const goToNextCategory = useCallback(() => {
    if (activeCategoryIndex < categories.length - 1) {
      handleCategoryChange(activeCategoryIndex + 1);
    }
  }, [activeCategoryIndex, categories.length, handleCategoryChange]);

  const goToPreviousCategory = useCallback(() => {
    if (activeCategoryIndex > 0) {
      handleCategoryChange(activeCategoryIndex - 1);
    }
  }, [activeCategoryIndex, handleCategoryChange]);

  // Next restaurant with load more and loop back only when NO more data
  const goToNextRestaurant = useCallback(() => {
    if (activeRestaurantIndex < restaurantsInCategory.length - 1) {
      handleRestaurantChange(activeRestaurantIndex + 1);
    } else if (hasNextPage && !isFetchingNextPage) {
      // At end but more pages available - load next page
      fetchNextPage();
    } else if (!hasNextPage) {
      // At end and no more pages - loop back to start
      handleRestaurantChange(0);
    }
  }, [activeRestaurantIndex, restaurantsInCategory.length, hasNextPage, isFetchingNextPage, fetchNextPage, handleRestaurantChange]);

  const goToPreviousRestaurant = useCallback(() => {
    if (activeRestaurantIndex > 0) {
      handleRestaurantChange(activeRestaurantIndex - 1);
    } else {
      // At start - loop to end
      handleRestaurantChange(restaurantsInCategory.length - 1);
    }
  }, [activeRestaurantIndex, handleRestaurantChange, restaurantsInCategory.length]);

  const refresh = useCallback(async () => {
    await Promise.all([
      queryClient.resetQueries({ queryKey: ['restaurant-types', 'all'] }),
      queryClient.resetQueries({ queryKey: ['restaurants', 'by-category'] }),
      // Small delay to ensure UI feels like it's refreshing
      new Promise(resolve => setTimeout(resolve, 800))
    ]);
  }, [queryClient]);

  return {
    // State
    categories,
    activeCategoryIndex,
    activeCategory,
    restaurantsInCategory,
    activeRestaurantIndex,
    activeRestaurant,
    backgroundImage,
    filter,

    // Handlers
    prepareCategory,
    handleCategoryChange,
    handleRestaurantChange,
    handleFilterChange,
    refresh,

    // Navigation
    goToNextCategory,
    goToPreviousCategory,
    goToNextRestaurant,
    goToPreviousRestaurant,

    // Status
    isCategoriesLoading,
    isCategoriesError,
    refetchCategories,
    isRestaurantsLoading,
    isFetchingNextPage,
    hasNextPage: hasNextPage || false,
    canGoToNextCategory: activeCategoryIndex < categories.length - 1,
    canGoToPreviousCategory: activeCategoryIndex > 0,
    canGoToNextRestaurant: activeRestaurantIndex < restaurantsInCategory.length - 1 || hasNextPage,
    canGoToPreviousRestaurant: activeRestaurantIndex > 0,
  };
}
