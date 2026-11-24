// HTTP wire DTOs from feat/enrich-mock-data-and-report-fix (7b11bdc).
export type BackendMenuOptionDTO = {
  id: number;
  name: string;
  priceAdjustment: number;
  isAvailable: boolean;
};

export type BackendMenuOptionGroupDTO = {
  id: number;
  name: string;
  minChoices?: number;
  maxChoices?: number;
  menuOptions: BackendMenuOptionDTO[];
};

export type BackendMenuDishDTO = {
  id: number;
  name: string;
  description: string;
  price: number;
  availabilityQuantity: number;
  imageUrl: string;
  menuOptionGroupCount: number;
  menuOptionGroups: BackendMenuOptionGroupDTO[];
};

export type BackendDishCategoryDTO = {
  id: number;
  name: string;
  dishes: BackendMenuDishDTO[];
};

export type BackendRestaurantMenuDTO = {
  id: number;
  name: string;
  dishes: BackendDishCategoryDTO[]; // This is actually categories with dishes inside
};

export type BackendRestaurantDetailDTO = {
  id: number;
  name: string;
  slug: string;
  address: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  contactPhone?: string;
  status: string;
  commissionRate?: number;
  oneStarCount?: number;
  twoStarCount?: number;
  threeStarCount?: number;
  fourStarCount?: number;
  fiveStarCount?: number;
  averageRating?: number;
  schedule?: string;
  distance?: number;
  avatarUrl?: string;
  coverImageUrl?: string;
  owner?: { id: number; name: string };
  restaurantTypes?: { id: number; name: string };
};

export type BackendDishDTO = {
  id: number;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  availabilityQuantity: number;
  restaurant?: { id: number };
  category?: { id: number; name: string };
  menuOptionGroups?: Array<{
    id: number;
    title: string;
    required: boolean;
    minSelect: number;
    maxSelect: number;
    options: Array<{ id: number; name: string; price: number }>;
  }>;
};

export type MenuCategoryDTO = {
  id: number;
  name: string;
  slug?: string;
  restaurant?: { id: number };
  displayOrder?: number;
};

export type ResRestaurantDTO = {
  id: number;
  name: string;
  slug: string;
  address: string;
  description?: string;
  latitude?: number;
  longitude?: number;
  status?: string;
  averageRating?: number;
  schedule?: string;
  avatarUrl?: string;
  coverImageUrl?: string;
  // Rating counts
  oneStarCount?: number;
  twoStarCount?: number;
  threeStarCount?: number;
  fourStarCount?: number;
  fiveStarCount?: number;
};
