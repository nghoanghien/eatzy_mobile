import React, { memo, useDeferredValue, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  runOnJS,
  scrollTo,
  useAnimatedReaction,
  useAnimatedRef,
  useAnimatedScrollHandler,
  type SharedValue,
} from "react-native-reanimated";
import { useIsTablet, usePageWidth } from "@repo/app-ui";
import type { CartItem, Dish, MenuCategory } from "@repo/types";
import { CheckCircle2, Pressable } from "@repo/ui";
import { useRestaurantCart } from "@/features/cart/hooks/useCart";
import DishCard from "./DishCard";
import { useWideRestaurant } from "./WideRestaurant";

interface RestaurantCategoryTabsProps {
  categories: MenuCategory[];
  /** The section that is on the screen. */
  spiedId: SharedValue<string | null>;
  /** How far the tabs are scrolled, the same in both copies of them. */
  offset: SharedValue<number>;
  isPinned: SharedValue<boolean>;
  /** The copy that stays at the top of the page. */
  isPinnedCopy?: boolean;
  onSelect: (id: string) => void;
}

/**
 * Horizontal category tabs (scroll-spy highlights the active one). There are two of them: one scrolls away with the page,
 * the other one stands still at the top from then on. Moving a single one along with the scroll made it shake. They keep
 * the active one to themselves, for the page takes long to render.
 */
export function RestaurantCategoryTabs({
  categories,
  spiedId,
  offset,
  isPinned,
  isPinnedCopy = false,
  onSelect,
}: RestaurantCategoryTabsProps) {
  const isTablet = useIsTablet();
  const row = useAnimatedRef<Animated.ScrollView>();
  const [activeId, setActiveId] = useState<string | null>(null);
  useAnimatedReaction(
    () => spiedId.value,
    (id, last) => {
      if (id !== last) runOnJS(setActiveId)(id);
    },
  );
  useAnimatedReaction(
    () => isPinned.value === isPinnedCopy,
    (isOn, wasOn) => {
      if (isOn && !wasOn) scrollTo(row, offset.value, 0, false);
    },
  );
  const onScroll = useAnimatedScrollHandler((e) => {
    if (isPinned.value === isPinnedCopy) offset.value = e.contentOffset.x;
  });

  return (
    <View className="bg-[#F7F7F7] border-b-2 border-gray-300">
      <Animated.ScrollView
        ref={row}
        horizontal
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={
          isTablet
            ? { gap: 32, paddingHorizontal: 20, paddingVertical: 12 }
            : { gap: 24, paddingHorizontal: 16, paddingVertical: 16 }
        }
      >
        {categories.map((c, idx) => (
          <Pressable
            key={c.id && c.id !== "NaN" ? c.id : `cat-tab-${idx}`}
            sound="tap"
            onPress={() => onSelect(c.id)}
            className="pb-1"
          >
            <Text
              className={`${isTablet ? "text-[28px] leading-[42px]" : "text-[20px]"} font-bold uppercase font-anton ${
                (activeId ?? categories[0]?.id) === c.id ? "text-[#1A1A1A]" : "text-gray-400"
              }`}
              style={{ letterSpacing: -0.2 }}
            >
              {c.name}
            </Text>
          </Pressable>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

interface RestaurantMenuProps {
  categories: MenuCategory[];
  allDishes: Dish[];
  restaurantId: number | null;
  onDishPress: (dish: Dish) => void;
  onSectionLayout: (categoryId: string, y: number) => void;
}

export function RestaurantMenu({ restaurantId, ...props }: RestaurantMenuProps) {
  const { cartItems, changeQuantity } = useRestaurantCart(restaurantId);
  // The cart itself comes first: there are many dishes, and somebody may be tapping fast
  return <MenuGrid {...props} cartItems={useDeferredValue(cartItems)} changeQuantity={changeQuantity} />;
}

interface MenuGridProps extends Omit<RestaurantMenuProps, "restaurantId"> {
  cartItems: CartItem[];
  changeQuantity: (item: CartItem, by: number) => void;
}

/** Category sections with a grid of dish cards, two in a row on a phone and three on a tablet. */
const MenuGrid = memo(function MenuGrid({
  categories,
  allDishes,
  cartItems,
  onDishPress,
  changeQuantity,
  onSectionLayout,
}: MenuGridProps) {
  const isTablet = useIsTablet();
  const pageWidth = usePageWidth();
  const wide = useWideRestaurant();
  const gap = isTablet ? wide.cardGap : 6;
  const cardWidth = isTablet ? wide.cardWidth : (pageWidth - 12 - gap) / 2;
  const getDishCount = (dishId: string) =>
    cartItems.filter((item) => String(item.dish.id) === dishId).reduce((sum, item) => sum + item.quantity, 0);
  const getCartItem = (dishId: string) => cartItems.find((item) => String(item.dish.id) === dishId);

  return (
    <View className={isTablet ? "gap-12" : "px-1.5 gap-12"}>
      {categories.map((c, idx) => {
        const dishes = allDishes.filter((dish) => dish.menuCategoryId === c.id);
        return (
          <View
            key={c.id && c.id !== "NaN" ? c.id : `cat-${idx}`}
            onLayout={(e) => onSectionLayout(c.id, e.nativeEvent.layout.y)}
          >
            <View className="items-center mb-6">
              <Text
                className={`${isTablet ? "text-[24px]" : "text-[20px]"} font-bold text-[#1A1A1A] uppercase tracking-wide font-anton`}
              >
                {c.name}
              </Text>
            </View>

            <View className="flex-row flex-wrap" style={{ gap }}>
              {dishes.map((d) => {
                const cartItem = getCartItem(d.id);
                return (
                  <View key={d.id} style={{ width: cardWidth }}>
                    <DishCard
                      dish={d}
                      width={cardWidth}
                      count={getDishCount(d.id)}
                      onAdd={() => onDishPress(d)}
                      onPress={() => onDishPress(d)}
                      onRemove={() => cartItem && changeQuantity(cartItem, -1)}
                    />
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}

      <View className="pb-28 flex-row items-center justify-center gap-4 opacity-60">
        <View className="h-px bg-gray-300 w-20" />
        <View className="items-center gap-2">
          <CheckCircle2 size={14} color="#9CA3AF" />
          <Text className="text-[14px] font-bold text-gray-400 uppercase font-anton">End of list</Text>
        </View>
        <View className="h-px bg-gray-300 w-20" />
      </View>
    </View>
  );
});
