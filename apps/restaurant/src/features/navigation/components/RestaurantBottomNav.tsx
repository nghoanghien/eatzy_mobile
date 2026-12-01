import React, { useRef, useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Dimensions,
  Pressable,
  LayoutChangeEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { BlurView } from "expo-blur";
import Svg, { Defs, LinearGradient, Stop, Rect } from "react-native-svg";
import {
  ShoppingCart,
  UtensilsCrossed,
  History,
  Star,
  Store,
  BarChart3,
  Wallet,
  User,
  haptic,
} from "@repo/ui";
import { useBottomNav } from "../context/BottomNavContext";
import { RestaurantNavTabId } from "../types/navigation.types";
import { useRestaurantOrders } from "../../orders/hooks/useRestaurantOrders";

interface TabItemConfig {
  id: RestaurantNavTabId;
  label: string;
  icon: any;
  route: string;
}

const TABS: TabItemConfig[] = [
  { id: "orders", label: "Đơn hàng", icon: ShoppingCart, route: "/orders" },
  { id: "menu", label: "Thực đơn", icon: UtensilsCrossed, route: "/menu" },
  { id: "history", label: "Lịch sử", icon: History, route: "/history" },
  { id: "reviews", label: "Đánh giá", icon: Star, route: "/reviews" },
  { id: "store", label: "Cửa hàng", icon: Store, route: "/store" },
  { id: "reports", label: "Báo cáo", icon: BarChart3, route: "/reports" },
  { id: "wallet", label: "Ví", icon: Wallet, route: "/wallet" },
  { id: "profile", label: "Tài khoản", icon: User, route: "/profile" },
];

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface TabButtonProps {
  tab: TabItemConfig;
  isActive: boolean;
  itemWidth: number;
  pendingCount: number;
  onPress: () => void;
}

const TabButton: React.FC<TabButtonProps> = ({
  tab,
  isActive,
  itemWidth,
  pendingCount,
  onPress,
}) => {
  const isOrders = tab.id === "orders";
  const Icon = tab.icon;

  // Spring press animation matching whileTap={{ scale: 0.94 }}
  const tapScale = useSharedValue(1);

  // Circle spring scale: 1.1x when active (or always 1.1x for orders hero)
  const circleScale = useSharedValue(isOrders ? 1.1 : isActive ? 1.1 : 1);

  useEffect(() => {
    circleScale.value = withSpring(isOrders ? 1.1 : isActive ? 1.1 : 1, {
      stiffness: 180,
      damping: 14,
    });
  }, [isActive, isOrders]);

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: tapScale.value }],
  }));

  const animatedCircleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: circleScale.value }],
  }));

  const handlePressIn = () => {
    tapScale.value = withSpring(0.94, {
      stiffness: 180,
      damping: 10,
    });
  };

  const handlePressOut = () => {
    tapScale.value = withSpring(1, {
      stiffness: 180,
      damping: 10,
    });
  };

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        {
          width: itemWidth,
          height: 60,
          alignItems: "center",
          justifyContent: "center",
        },
        animatedButtonStyle,
      ]}
    >
      {/* Circle Icon Container */}
      {isOrders ? (
        // Orders Hero Center Button (56x56 scaled to 1.1x = ~61.6px)
        <Animated.View
          style={[
            styles.ordersCircleBase,
            isActive ? styles.ordersCircleActive : styles.ordersCircleInactive,
            animatedCircleStyle,
          ]}
        >
          <View style={styles.iconWrapper}>
            <Icon
              size={28}
              color={isActive ? "#FFFFFF" : "#9CA3AF"}
              strokeWidth={2.5}
            />
          </View>

          {/* Pending notification badge */}
          {pendingCount > 0 ? (
            <View style={styles.badgeContainer}>
              <Text style={styles.badgeText}>{pendingCount}</Text>
            </View>
          ) : null}
        </Animated.View>
      ) : (
        // Secondary Tabs (48x48, scale 1.1x on active) + Label
        <>
          <Animated.View
            style={[
              styles.secondaryCircleBase,
              isActive
                ? styles.secondaryCircleActive
                : styles.secondaryCircleInactive,
              animatedCircleStyle,
            ]}
          >
            <View style={styles.iconWrapper}>
              <Icon
                size={24}
                color={isActive ? "#FFFFFF" : "#9CA3AF"}
                strokeWidth={2.5}
              />
            </View>
          </Animated.View>

          {/* Label matching text-[10px] font-bold text-gray-400 mt-[-5px] (inactive) vs mt-1 text-black (active) */}
          <Text
            numberOfLines={1}
            style={[
              styles.tabLabelBase,
              isActive ? styles.tabLabelActive : styles.tabLabelInactive,
            ]}
          >
            {tab.label}
          </Text>
        </>
      )}
    </AnimatedPressable>
  );
};

export interface RestaurantBottomNavProps {
  pendingOrdersCount?: number;
}

export const RestaurantBottomNav: React.FC<RestaurantBottomNavProps> = ({
  pendingOrdersCount: propPendingCount,
}) => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const scrollViewRef = useRef<ScrollView>(null);
  const { isVisible, setActiveTab } = useBottomNav();
  const { counts } = useRestaurantOrders();

  const [containerWidth, setContainerWidth] = useState(() =>
    Math.max(Dimensions.get("window").width - 16, 320)
  );

  const pendingOrdersCount = propPendingCount ?? counts.pending;

  // Calculate 1/5 width matching w-1/5 flex-shrink-0 (5 visible tabs)
  const itemWidth = useMemo(() => {
    return Math.max(Math.floor(containerWidth / 5), 72);
  }, [containerWidth]);

  // Detect current route
  const currentTabId: RestaurantNavTabId = useMemo(() => {
    if (!pathname) return "orders";
    if (pathname.includes("menu")) return "menu";
    if (pathname.includes("history")) return "history";
    if (pathname.includes("reviews")) return "reviews";
    if (pathname.includes("store")) return "store";
    if (pathname.includes("reports")) return "reports";
    if (pathname.includes("wallet")) return "wallet";
    if (pathname.includes("profile")) return "profile";
    return "orders";
  }, [pathname]);

  // Auto-scroll to center active tab on route change matching web container.scrollTo
  useEffect(() => {
    const activeIndex = TABS.findIndex((tab) => tab.id === currentTabId);
    if (activeIndex >= 0 && scrollViewRef.current && containerWidth > 0) {
      const activeOffsetLeft = activeIndex * itemWidth;
      const targetScroll = activeOffsetLeft - containerWidth / 2 + itemWidth / 2;
      scrollViewRef.current.scrollTo({
        x: Math.max(0, targetScroll),
        animated: true,
      });
    }
  }, [currentTabId, containerWidth, itemWidth]);

  // Spring entrance / exit animation matching Framer Motion:
  // initial={{ y: 100, opacity: 0 }}
  // animate={{ y: isVisible ? 0 : 120, opacity: isVisible ? 1 : 0 }}
  // transition={{ duration: 0.4, type: 'spring', damping: 22, stiffness: 150 }}
  const animatedContainerStyle = useAnimatedStyle(() => {
    return {
      transform: [
        {
          translateY: withSpring(isVisible ? 0 : 120, {
            damping: 22,
            stiffness: 150,
          }),
        },
      ],
      opacity: withSpring(isVisible ? 1 : 0, {
        damping: 22,
        stiffness: 150,
      }),
    };
  }, [isVisible]);

  const handleTabPress = (tab: TabItemConfig) => {
    haptic.selection();
    setActiveTab(tab.id);

    if (tab.id === "orders") {
      router.replace("/orders");
    } else {
      router.replace(tab.route as any);
    }
  };

  const handleLayout = (e: LayoutChangeEvent) => {
    const width = e.nativeEvent.layout.width;
    if (width > 0 && Math.abs(width - containerWidth) > 2) {
      setContainerWidth(width);
    }
  };

  return (
    <Animated.View
      onLayout={handleLayout}
      style={[
        styles.outerWrapper,
        {
          bottom: Math.max(insets.bottom, 8),
        },
        animatedContainerStyle,
      ]}
      pointerEvents={isVisible ? "auto" : "none"}
    >
      {/* Shadow layer: separate from inner container to avoid iOS shadow clipping */}
      <View style={styles.shadowLayer}>
        {/* Inner Glass pill container: rounded-[32px] border border-white/40 overflow-hidden */}
        <View style={styles.glassContainer}>
          {/* Hardware-accelerated native frosted glass blur matching backdrop-blur-xl */}
          <BlurView
            intensity={70}
            tint="light"
            experimentalBlurMethod="dimezisBlurView"
            style={StyleSheet.absoluteFill}
          />

          {/* Translucent white tint layer matching bg-white/70 */}
          <View style={styles.translucentTint} />

          {/* Left soft edge fade indicator for horizontal scroll */}
          <View pointerEvents="none" style={styles.edgeFadeLeft}>
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="edgeFadeLeftGrad" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.35" />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#edgeFadeLeftGrad)" />
            </Svg>
          </View>

          {/* Right soft edge fade indicator for horizontal scroll */}
          <View pointerEvents="none" style={styles.edgeFadeRight}>
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="edgeFadeRightGrad" x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
                  <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0.35" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#edgeFadeRightGrad)" />
            </Svg>
          </View>

          {/* Horizontal scrollable tabs matching flex overflow-x-auto scrollbar-none py-2 */}
          <ScrollView
            ref={scrollViewRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            style={styles.scrollView}
          >
            {TABS.map((tab) => {
              const isActive = tab.id === currentTabId;
              return (
                <TabButton
                  key={tab.id}
                  tab={tab}
                  isActive={isActive}
                  itemWidth={itemWidth}
                  pendingCount={pendingOrdersCount}
                  onPress={() => handleTabPress(tab)}
                />
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  outerWrapper: {
    position: "absolute",
    left: 8,
    right: 8,
    zIndex: 50,
  },
  shadowLayer: {
    borderRadius: 32,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 12,
    backgroundColor: "transparent",
  },
  glassContainer: {
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.45)",
    overflow: "hidden",
    position: "relative",
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  translucentTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255, 255, 255, 0.70)",
  },
  edgeFadeLeft: {
    position: "absolute",
    left: 8,
    top: 0,
    bottom: 0,
    width: 24,
    zIndex: 20,
  },
  edgeFadeRight: {
    position: "absolute",
    right: 8,
    top: 0,
    bottom: 0,
    width: 24,
    zIndex: 20,
  },
  scrollView: {
    width: "100%",
  },
  scrollContent: {
    alignItems: "center",
    paddingVertical: 8,
  },
  iconWrapper: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  // Orders Hero Tab Styles
  ordersCircleBase: {
    width: 56,
    height: 56,
    marginHorizontal: 12,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  ordersCircleActive: {
    backgroundColor: "#000000",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  ordersCircleInactive: {
    backgroundColor: "rgba(255, 255, 255, 0.20)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.70)",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  badgeContainer: {
    position: "absolute",
    top: -2,
    right: -2,
    backgroundColor: "#FACC15",
    borderWidth: 1,
    borderColor: "#000000",
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    zIndex: 30,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#000000",
    lineHeight: 12,
  },
  // Secondary Tab Styles
  secondaryCircleBase: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    zIndex: 10,
  },
  secondaryCircleActive: {
    backgroundColor: "#000000",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  secondaryCircleInactive: {
    backgroundColor: "transparent",
  },
  tabLabelBase: {
    fontSize: 10,
    fontWeight: "700",
    position: "relative",
    zIndex: 20,
  },
  tabLabelActive: {
    marginTop: 4,
    color: "#000000",
  },
  tabLabelInactive: {
    marginTop: -5,
    color: "#9CA3AF",
  },
});

export default RestaurantBottomNav;