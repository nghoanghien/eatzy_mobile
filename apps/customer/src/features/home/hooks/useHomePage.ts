import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { restaurantApi } from "@repo/api";
import { useUserLocation } from "@repo/hooks";
import { useAuthStore } from "@repo/store";
import { formatVnd } from "@repo/lib";

export const CATEGORIES = [
  { id: "all", name: "Tất cả", icon: "✨" },
  { id: "pho", name: "Phở & Bún", icon: "🍜" },
  { id: "rice", name: "Cơm tấm", icon: "🍚" },
  { id: "drink", name: "Trà sữa & Cafe", icon: "🧋" },
  { id: "fastfood", name: "Gà rán & Burger", icon: "🍔" },
  { id: "healthy", name: "Healthy & Salad", icon: "🥗" },
];

export function useHomePage() {
  const { user, logout } = useAuthStore();
  const { location } = useUserLocation();
  const address = location?.address || "Khu Công Nghệ Cao, TP. Thủ Đức, TP. Hồ Chí Minh";
  const [selectedCategory, setSelectedCategory] = useState("all");

  const { data: restaurants = [], isLoading, refetch } = useQuery({
    queryKey: ["restaurants", selectedCategory],
    queryFn: async () => {
      const res = await restaurantApi.getAllRestaurants();
      return res.data?.result || [];
    },
  });

  const featuredRestaurants = useMemo(() => {
    return restaurants.slice(0, 5);
  }, [restaurants]);

  return {
    user,
    logout,
    address,
    selectedCategory,
    setSelectedCategory,
    restaurants,
    featuredRestaurants,
    isLoading,
    refetch,
    formatVnd,
  };
}

export const useHomeData = useHomePage;
export default useHomePage;
