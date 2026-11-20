import type { Restaurant, Dish, MenuCategory, RestaurantMagazine, RestaurantStatus } from '@repo/types';
import type { RestaurantWithMenu } from '../hooks/useSearch';

/**
 * Maps a RestaurantMagazine DTO from the backend to the UI-friendly RestaurantWithMenu format.
 * This includes generating placeholder dishes if none are provided and assigning a layout type.
 * 
 * @param magazine The restaurant magazine data from API
 * @param layoutIndex Index to determine layout type (1-10)
 * @returns RestaurantWithMenu formatted object
 */
export function mapMagazineToRestaurantWithMenu(
  magazine: RestaurantMagazine,
  layoutIndex: number,
  seed: string | number = 0
): RestaurantWithMenu {
  const rawCategories = Array.isArray(magazine.category)
    ? magazine.category
    : (magazine.category ? [magazine.category as any] : []);

  const menuCategories: MenuCategory[] = rawCategories.map((cat, idx) => ({
    id: String(cat.id),
    name: cat.name,
    restaurantId: String(magazine.id),
    displayOrder: idx + 1,
  }));

  let dishes: Dish[] = rawCategories.flatMap(cat =>
    (Array.isArray(cat.dishes) ? cat.dishes : []).map((dish: { id: number | string; name: string; description?: string | null; price: number; imageUrl?: string | null }) => ({
      id: String(dish.id),
      name: dish.name,
      description: dish.description || '',
      price: dish.price,
      imageUrl: dish.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400',
      restaurantId: String(magazine.id),
      menuCategoryId: String(cat.id),
      availableQuantity: 100,
      isAvailable: true,
      rating: magazine.averageRating || 4.5,
    }))
  );

  // Fallback: If no dishes, create a placeholder dish to prevent UI errors
  if (dishes.length === 0) {
    dishes = [{
      id: `placeholder-${magazine.id}`,
      name: magazine.name,
      description: magazine.description || 'Explore the dishes here',
      price: 0,
      imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400',
      restaurantId: String(magazine.id),
      menuCategoryId: 'default',
      availableQuantity: 0,
      isAvailable: true,
      rating: magazine.averageRating || 4.5,
    }];
  }

  const restaurant: Restaurant = {
    id: magazine.id,
    name: magazine.name,
    slug: magazine.slug,
    categories: [],
    status: (magazine.status as RestaurantStatus) || 'OPEN',
    rating: magazine.averageRating || 0,
    address: magazine.address,
    description: magazine.description,
    imageUrl: magazine.avatarUrl || magazine.coverImageUrl || dishes[0]?.imageUrl || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800',
    avatarUrl: magazine.avatarUrl,
    coverImageUrl: magazine.coverImageUrl,
    reviewCount: (magazine.oneStarCount || 0) + (magazine.twoStarCount || 0) +
      (magazine.threeStarCount || 0) + (magazine.fourStarCount || 0) +
      (magazine.fiveStarCount || 0),
  };

  // Stable pseudo-random layout selection (1-11) based on restaurant metadata and seed
  // This ensures variety while maintaining stability within the same result set
  const idStr = String(magazine.id);
  const seedStr = String(seed);
  const combined = idStr + magazine.name + seedStr;
  const hash = combined.split('').reduce((acc, char) => {
    return ((acc << 5) - acc) + char.charCodeAt(0) | 0;
  }, 0);

  // Use 11 as we have 11 layouts (MagazineLayout1 to MagazineLayout11)
  const stableLayoutType = (Math.abs(hash + (layoutIndex * 13)) % 11) + 1;

  return {
    restaurant,
    dishes,
    menuCategories,
    layoutType: stableLayoutType,
    distance: magazine.distance,
    finalScore: magazine.finalScore,
  };
}
