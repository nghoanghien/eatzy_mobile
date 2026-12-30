import { http } from "../http";
import { contains } from "../filter";
import type { IBackendRes, ResultPaginationDTO, Restaurant, RestaurantMagazine, NearbyRestaurantsParams, UpdateRestaurantRequest } from "../../../types/src";

// ======== Types ========

export type PaginationParams = {
  page?: number;
  size?: number;
  sort?: string;
};

export type RestaurantSearchParams = PaginationParams & {
  filter?: string;
};

import type { ResRestaurantDTO } from "@repo/types/restaurant-contract/web-wire";
export type { ResRestaurantDTO } from "@repo/types/restaurant-contract/web-wire";

// ======== API ========

export const restaurantApi = {
  // Get all restaurants with pagination
  getAllRestaurants: (params?: RestaurantSearchParams) => {
    const queryParams = new URLSearchParams();
    if (params?.page !== undefined) queryParams.append('page', params.page.toString());
    if (params?.size !== undefined) queryParams.append('size', params.size.toString());
    if (params?.sort) queryParams.append('sort', params.sort);
    if (params?.filter) queryParams.append('filter', params.filter);

    return http.get<IBackendRes<ResultPaginationDTO<Restaurant[]>>>(
      `/api/v1/restaurants${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
    ) as unknown as Promise<IBackendRes<ResultPaginationDTO<Restaurant[]>>>;
  },

  // Get restaurant by ID
  getRestaurantById: (id: number) => {
    return http.get<IBackendRes<ResRestaurantDTO>>(`/api/v1/restaurants/${id}`);
  },

  // Get restaurant by slug
  getRestaurantBySlug: (slug: string) => {
    return http.get<IBackendRes<ResRestaurantDTO>>(`/api/v1/restaurants/slug/${slug}`);
  },

  // Get restaurant menu by ID
  getRestaurantMenu: (id: number) => {
    return http.get<IBackendRes<unknown>>(`/api/v1/restaurants/${id}/menu`);
  },

  // Search restaurants by name
  searchRestaurants: (query: string, params?: PaginationParams) => {
    const searchParams: RestaurantSearchParams = {
      ...params,
      filter: contains(["name"], query),
    };
    return restaurantApi.getAllRestaurants(searchParams);
  },

  // Update restaurant
  updateRestaurant: (restaurant: UpdateRestaurantRequest) => {
    return http.put<IBackendRes<ResRestaurantDTO>>("/api/v1/restaurants", restaurant);
  },

  // Create restaurant
  createRestaurant: (restaurant: any) => {
    return http.post<IBackendRes<ResRestaurantDTO>>("/api/v1/restaurants", restaurant);
  },

  /** Of a store that somebody applied with. */
  approveRestaurant: (id: number) => http.post<IBackendRes<ResRestaurantDTO>>(`/api/v1/restaurants/${id}/approve`),

  /** The owner reads the reason, and can apply again. */
  rejectRestaurant: (id: number, reason: string) =>
    http.post<IBackendRes<ResRestaurantDTO>>(`/api/v1/restaurants/${id}/reject`, { reason }),

  // Delete restaurant
  deleteRestaurant: (id: number) => {
    return http.delete<IBackendRes<void>>(`/api/v1/restaurants/${id}`);
  },

  // Get nearby restaurants with personalized ranking
  getNearbyRestaurants: (params: NearbyRestaurantsParams) => {
    const queryParams = new URLSearchParams();
    queryParams.append('latitude', params.latitude.toString());
    queryParams.append('longitude', params.longitude.toString());

    if (params.search?.trim()) {
      queryParams.append('search', params.search.trim());
    }
    // Build JPA Specification filter string (Turkraft SpringFilter syntax)
    const filters: string[] = [];

    if (params.typeId !== undefined) {
      filters.push(`restaurantTypes.id:${params.typeId}`);
    }

    // Add price range filter linking to dishes.price
    if ((params.minPrice !== undefined && params.minPrice > 0) ||
      (params.maxPrice !== undefined && params.maxPrice < 500000)) {
      const min = params.minPrice || 0;
      const max = params.maxPrice || 5000000;
      filters.push(`dishes.price>=${min} and dishes.price<=${max}`);
    }

    if (filters.length > 0) {
      queryParams.append('filter', filters.join(' and '));
    }
    if (params.page !== undefined) {
      queryParams.append('page', params.page.toString());
    }
    if (params.size !== undefined) {
      queryParams.append('size', params.size.toString());
    }
    if (params.sort) {
      queryParams.append('sort', params.sort);
    }

    return http.get<IBackendRes<ResultPaginationDTO<RestaurantMagazine[]>>>(
      `/api/v1/restaurants/nearby?${queryParams.toString()}`
    ) as unknown as Promise<IBackendRes<ResultPaginationDTO<RestaurantMagazine[]>>>;
  },

  // Open restaurant (for owner)
  openRestaurant: (id: number) => {
    return http.post<IBackendRes<ResRestaurantDTO>>(`/api/v1/restaurants/${id}/open`, {});
  },

  // Close restaurant (for owner)
  closeRestaurant: (id: number) => {
    return http.post<IBackendRes<ResRestaurantDTO>>(`/api/v1/restaurants/${id}/close`, {});
  },

  // Open my restaurant (for current owner)
  openMyRestaurant: () => {
    return http.post<IBackendRes<ResRestaurantDTO>>(`/api/v1/restaurants/open`, {});
  },

  // Close my restaurant (for current owner)
  closeMyRestaurant: () => {
    return http.post<IBackendRes<ResRestaurantDTO>>(`/api/v1/restaurants/close`, {});
  },

  // Get my restaurant status
  getMyRestaurantStatus: () => {
    return http.get<IBackendRes<{ status: string }>>(`/api/v1/restaurants/my-restaurant/status`);
  },
};
