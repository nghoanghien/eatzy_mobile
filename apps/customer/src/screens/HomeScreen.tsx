import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  RefreshControl,
  StatusBar,
  Dimensions,
  Alert,
} from "react-native";
import {
  MapPin,
  Search,
  Star,
  ShoppingBag,
  Power,
  ChevronRight,
  ChevronLeft,
  List,
  RefreshCcw,
} from "@repo/ui";
import { useAuthStore } from "@repo/store";
import { mockDb } from "@repo/mock";
import { formatVND } from "@repo/lib";

const { width } = Dimensions.get("window");

interface HomeScreenProps {
  onLogout: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onLogout }) => {
  const { user, logout } = useAuthStore();
  const [categories, setCategories] = useState<any[]>([]);
  const [activeCategoryIndex, setActiveCategoryIndex] = useState(0);
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [activeRestaurantIndex, setActiveRestaurantIndex] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const cats = mockDb.getCategories();
    setCategories(cats);

    const allRest = mockDb.getAllRestaurants()?.result || [];
    setRestaurants(allRest);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    setTimeout(() => {
      loadData();
      setIsRefreshing(false);
    }, 600);
  };

  const activeCategory = categories[activeCategoryIndex] || categories[0];

  // Filter restaurants by category or show sample
  const displayedRestaurants = restaurants.length > 0 ? restaurants : [
    {
      id: 101,
      name: "Tokyo Sushi Omakase",
      address: "15 Lê Thánh Tôn, Bến Nghé, Quận 1",
      rating: 4.9,
      reviewCount: 320,
      imageUrl: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?q=80&w=800&auto=format&fit=crop",
      deliveryTime: "20-30 min",
      distance: "1.2 km",
      discount: "20% OFF",
      dishes: ["Sashimi Salmon King", "Nigiri Wagyu Truffle", "Miso Soup"],
    },
    {
      id: 102,
      name: "Artisanal Wood-Fired Pizza",
      address: "28 Thảo Điền, Quận 2",
      rating: 4.8,
      reviewCount: 285,
      imageUrl: "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=800&auto=format&fit=crop",
      deliveryTime: "25-35 min",
      distance: "2.5 km",
      discount: "FREE SHIP",
      dishes: ["Pizza Burrata Tartufo", "Parma Ham Rocket", "Panna Cotta"],
    },
  ];

  const currentRestaurant = displayedRestaurants[activeRestaurantIndex] || displayedRestaurants[0];

  const handleNextRestaurant = () => {
    setActiveRestaurantIndex((prev) => (prev + 1) % displayedRestaurants.length);
  };

  const handlePrevRestaurant = () => {
    setActiveRestaurantIndex((prev) => (prev - 1 + displayedRestaurants.length) % displayedRestaurants.length);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Top Header / Delivery Location */}
      <View style={styles.topHeader}>
        <View style={styles.locationContainer}>
          <View style={styles.locationIconBadge}>
            <MapPin size={16} color="#84CC16" strokeWidth={2.5} />
          </View>
          <View>
            <Text style={styles.locationLabel}>GIAO ĐẾN</Text>
            <Text style={styles.locationAddress} numberOfLines={1}>
              Quận 1, TP. Hồ Chí Minh
            </Text>
          </View>
        </View>

        <View style={styles.headerRightActions}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={() => Alert.alert("Giỏ hàng", "Giỏ hàng hiện tại đang trống")}
          >
            <ShoppingBag size={18} color="#FFFFFF" strokeWidth={2.2} />
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>2</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.headerIconButton, styles.logoutButton]}
            onPress={() => {
              logout();
              onLogout();
            }}
          >
            <Power size={18} color="#FB4141" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#84CC16"
            colors={["#84CC16"]}
          />
        }
      >
        {/* Search Bar Capsule */}
        <TouchableOpacity
          activeOpacity={0.8}
          style={styles.searchBar}
          onPress={() => Alert.alert("Tìm kiếm", "Tìm món ăn, nhà hàng yêu thích của bạn...")}
        >
          <Search size={18} color="#9CA3AF" strokeWidth={2.5} />
          <Text style={styles.searchPlaceholder}>Tìm nhà hàng, món ngon, trà sữa...</Text>
        </TouchableOpacity>

        {/* Category Horizontal Scroller */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>COLLECTIONS</Text>
          <View style={styles.curatedBadge}>
            <Text style={styles.curatedBadgeText}>Issue 2026</Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {categories.map((cat, idx) => {
            const isActive = idx === activeCategoryIndex;
            return (
              <TouchableOpacity
                key={cat.id || idx}
                activeOpacity={0.85}
                onPress={() => {
                  setActiveCategoryIndex(idx);
                  setActiveRestaurantIndex(0);
                }}
                style={[
                  styles.categoryPill,
                  isActive && styles.categoryPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    isActive && styles.categoryTextActive,
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Featured Restaurant Magazine Slider */}
        <View style={styles.restaurantSliderSection}>
          <View style={styles.sliderHeaderRow}>
            <Text style={styles.sliderHeading}>FEATURED RESTAURANT</Text>
            <View style={styles.sliderControls}>
              <TouchableOpacity
                onPress={handlePrevRestaurant}
                style={styles.sliderNavBtn}
              >
                <ChevronLeft size={16} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
              <Text style={styles.sliderCountText}>
                {activeRestaurantIndex + 1} / {displayedRestaurants.length}
              </Text>
              <TouchableOpacity
                onPress={handleNextRestaurant}
                style={styles.sliderNavBtn}
              >
                <ChevronRight size={16} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Restaurant Card */}
          {currentRestaurant && (
            <View style={styles.restaurantCard}>
              <Image
                source={{
                  uri: currentRestaurant.imageUrl || "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?q=80&w=800",
                }}
                style={styles.restaurantCover}
                resizeMode="cover"
              />

              {/* Discount Tag */}
              <View style={styles.discountTag}>
                <Text style={styles.discountText}>20% OFF TODAY</Text>
              </View>

              <View style={styles.restaurantInfo}>
                <View style={styles.restaurantMainRow}>
                  <Text style={styles.restaurantName} numberOfLines={1}>
                    {currentRestaurant.name}
                  </Text>
                  <View style={styles.ratingBadge}>
                    <Star size={12} color="#F59E0B" />
                    <Text style={styles.ratingText}>{currentRestaurant.rating || "4.9"}</Text>
                  </View>
                </View>

                <Text style={styles.restaurantAddress} numberOfLines={1}>
                  {currentRestaurant.address || "Quận 1, TP. Hồ Chí Minh"}
                </Text>

                <View style={styles.metaRow}>
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>DISTANCE</Text>
                    <Text style={styles.metaValue}>1.4 km</Text>
                  </View>
                  <View style={styles.metaDivider} />
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>EST. TIME</Text>
                    <Text style={styles.metaValue}>20-25 MIN</Text>
                  </View>
                  <View style={styles.metaDivider} />
                  <View style={styles.metaItem}>
                    <Text style={styles.metaLabel}>DELIVERY</Text>
                    <Text style={[styles.metaValue, { color: "#84CC16" }]}>FREE</Text>
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.88}
                  style={styles.orderNowButton}
                  onPress={() => Alert.alert("Xem thực đơn", `Đang mở thực đơn quán: ${currentRestaurant.name}`)}
                >
                  <Text style={styles.orderNowText}>EXPLORE MENU & ORDER</Text>
                  <ChevronRight size={16} color="#000000" strokeWidth={3} />
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* Quick Recommendations Section */}
        <View style={styles.recommendSection}>
          <Text style={styles.recommendHeading}>POPULAR TASTES</Text>
          <View style={styles.foodGrid}>
            {[
              {
                id: 1,
                name: "Sashimi Cá Hồi Tươi",
                price: 185000,
                image: "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?q=80&w=400",
                orders: "1.4k orders",
              },
              {
                id: 2,
                name: "Phở Bò Tái Nạm Đặc Biệt",
                price: 95000,
                image: "https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?q=80&w=400",
                orders: "2.1k orders",
              },
            ].map((dish) => (
              <View key={dish.id} style={styles.foodCard}>
                <Image source={{ uri: dish.image }} style={styles.foodImage} />
                <View style={styles.foodContent}>
                  <Text style={styles.foodName} numberOfLines={1}>
                    {dish.name}
                  </Text>
                  <Text style={styles.foodOrders}>{dish.orders}</Text>
                  <View style={styles.foodPriceRow}>
                    <Text style={styles.foodPrice}>{formatVND(dish.price)}</Text>
                    <TouchableOpacity
                      style={styles.addMiniBtn}
                      onPress={() => Alert.alert("Thêm món", `Đã thêm ${dish.name} vào giỏ hàng!`)}
                    >
                      <Text style={styles.addMiniText}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0C0E",
  },
  topHeader: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(11, 12, 14, 0.95)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.06)",
  },
  locationContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 12,
  },
  locationIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(132, 204, 22, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    borderWidth: 1,
    borderColor: "rgba(132, 204, 22, 0.3)",
  },
  locationLabel: {
    fontSize: 9,
    fontWeight: "900",
    color: "#84CC16",
    letterSpacing: 1.2,
  },
  locationAddress: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
    maxWidth: 200,
  },
  headerRightActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  cartBadge: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#84CC16",
    alignItems: "center",
    justifyContent: "center",
  },
  cartBadgeText: {
    fontSize: 9,
    fontWeight: "900",
    color: "#000000",
  },
  logoutButton: {
    backgroundColor: "rgba(251, 65, 65, 0.12)",
  },
  scrollContent: {
    paddingBottom: 40,
  },
  searchBar: {
    marginHorizontal: 20,
    marginTop: 16,
    height: 52,
    backgroundColor: "rgba(255, 255, 255, 0.07)",
    borderRadius: 26,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  searchPlaceholder: {
    fontSize: 13,
    fontWeight: "600",
    color: "#9CA3AF",
    marginLeft: 10,
  },
  sectionHeader: {
    marginHorizontal: 20,
    marginTop: 24,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 2,
  },
  curatedBadge: {
    backgroundColor: "rgba(132, 204, 22, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  curatedBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#84CC16",
  },
  categoryScroll: {
    paddingHorizontal: 20,
    gap: 10,
  },
  categoryPill: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  categoryPillActive: {
    backgroundColor: "#84CC16",
    borderColor: "#84CC16",
  },
  categoryText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#D1D5DB",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  categoryTextActive: {
    color: "#000000",
  },
  restaurantSliderSection: {
    marginHorizontal: 20,
    marginTop: 28,
  },
  sliderHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  sliderHeading: {
    fontSize: 11,
    fontWeight: "900",
    color: "#9CA3AF",
    letterSpacing: 1.5,
  },
  sliderControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sliderNavBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  sliderCountText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 1,
  },
  restaurantCard: {
    backgroundColor: "#14161A",
    borderRadius: 28,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  restaurantCover: {
    width: "100%",
    height: 190,
  },
  discountTag: {
    position: "absolute",
    top: 14,
    left: 14,
    backgroundColor: "#84CC16",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  discountText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#000000",
    letterSpacing: 1,
  },
  restaurantInfo: {
    padding: 20,
  },
  restaurantMainRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  restaurantName: {
    fontSize: 20,
    fontWeight: "900",
    color: "#FFFFFF",
    flex: 1,
    marginRight: 8,
    letterSpacing: -0.5,
  },
  ratingBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#F59E0B",
  },
  restaurantAddress: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 4,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginTop: 16,
    justifyContent: "space-between",
  },
  metaItem: {
    alignItems: "center",
  },
  metaLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "#6B7280",
    letterSpacing: 1,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: "900",
    color: "#FFFFFF",
    marginTop: 2,
    letterSpacing: 0.5,
  },
  metaDivider: {
    width: 1,
    height: 20,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
  },
  orderNowButton: {
    backgroundColor: "#84CC16",
    height: 52,
    borderRadius: 18,
    marginTop: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  orderNowText: {
    fontSize: 13,
    fontWeight: "900",
    color: "#000000",
    letterSpacing: 1.2,
  },
  recommendSection: {
    marginHorizontal: 20,
    marginTop: 28,
  },
  recommendHeading: {
    fontSize: 11,
    fontWeight: "900",
    color: "#9CA3AF",
    letterSpacing: 1.5,
    marginBottom: 14,
  },
  foodGrid: {
    flexDirection: "row",
    gap: 14,
  },
  foodCard: {
    flex: 1,
    backgroundColor: "#14161A",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.06)",
  },
  foodImage: {
    width: "100%",
    height: 110,
  },
  foodContent: {
    padding: 12,
  },
  foodName: {
    fontSize: 13,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  foodOrders: {
    fontSize: 10,
    color: "#6B7280",
    marginTop: 2,
  },
  foodPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  foodPrice: {
    fontSize: 13,
    fontWeight: "900",
    color: "#84CC16",
  },
  addMiniBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  addMiniText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#FFFFFF",
    lineHeight: 18,
  },
});
