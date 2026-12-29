import React, { useEffect, useMemo, useState } from "react";
import { useHeaderShift } from "@/hooks/useHeaderShift";
import { useTabShown } from "@repo/app-ui";
import { useFlyTarget } from "@/components/fly/flyToCart";
import { Animated, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BellRing, Glass, MotiView, Search, ShoppingCart, Pressable } from "@repo/ui";
import { useCart } from "@/features/cart/hooks/useCart";
import { useUnreadCount } from "@/features/inbox/useCustomerInbox";

interface HomeHeaderProps {
  onSearchPress?: () => void;
  onCartPress?: () => void;
  onMessagesPress?: () => void;
  onLogoPress?: () => void;
  /** Light variant (grey buttons, dark text) used on white pages. */
  hideSearchIcon?: boolean;
  /** The page it belongs to. It stays mounted: building it again made it come in long after the page. */
  tab: "home" | "profile";
  isActive: boolean;
  /** Another page lies on top of the tabs. */
  isCovered: boolean;
  /** The page has its own search bar in this place. */
  isAway?: boolean;
}

/** Gone before it has slid away, or nobody would see it fade. */
const FADE = { inputRange: [0, 0.75, 1], outputRange: [1, 0, 0] };
const BADGE = "absolute min-w-[18px] h-[18px] px-1 rounded-full bg-primary items-center justify-center border";

/**
 * Floating top bar: bell for messages and notifications · my.Eatzy logo · search · cart.
 * Mobile branch of the web `HomeHeader` (the menu button is replaced by the bell on phones).
 */
function HomeHeader({
  onSearchPress,
  onCartPress,
  onMessagesPress,
  onLogoPress,
  hideSearchIcon = false,
  tab,
  isActive,
  isCovered,
  isAway = false,
}: HomeHeaderProps) {
  const insets = useSafeAreaInsets();
  const unreadCount = useUnreadCount();
  const isLight = hideSearchIcon;
  const shown = useTabShown(tab, isCovered);
  const hiddenBy = useHeaderShift(300);
  const [present] = useState(() => new Animated.Value(isAway ? 0 : 1));
  useEffect(() => {
    Animated.timing(present, { toValue: isAway ? 0 : 1, duration: 200, useNativeDriver: true }).start();
  }, [present, isAway]);
  // One value: with a new one for each render the header would flash
  const opacity = useMemo(
    () => Animated.multiply(Animated.multiply(shown, present), hiddenBy.interpolate(FADE)),
    [shown, present, hiddenBy],
  );
  const canTouch = isActive && !isAway;
  const cartRef = useFlyTarget("header-cart-button");

  const buttonClass = isLight ? "bg-gray-100 border border-gray-200" : "bg-white/10 border border-white/20";
  const iconColor = isLight ? "#111827" : "#FFFFFF";

  return (
    <Animated.View
      style={[
        styles.header,
        {
          opacity,
          transform: [{ translateY: hiddenBy.interpolate({ inputRange: [0, 1], outputRange: [0, -140] }) }],
        },
      ]}
      pointerEvents="box-none"
    >
      <View
        collapsable={false}
        className="flex-row items-center justify-between"
        style={{ paddingTop: insets.top + 12 }}
        pointerEvents={canTouch ? "box-none" : "none"}
        importantForAccessibility={canTouch ? "auto" : "no-hide-descendants"}
      >
        {/* Left: bell + logo */}
        <View className="flex-row items-center gap-2">
          <Pressable onPress={onMessagesPress} className="active:scale-95">
            <Glass className={`w-10 h-10 rounded-2xl backdrop-blur-md items-center justify-center ${buttonClass}`}>
              <MotiView from={{ rotate: "-90deg", opacity: 0 }} animate={{ rotate: "0deg", opacity: 1 }}>
                <BellRing size={20} strokeWidth={2.3} color={iconColor} />
              </MotiView>
            </Glass>
            {/* Outside of the glass, which cuts off what hangs over its edge */}
            {unreadCount > 0 && (
              <MotiView
                from={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`${BADGE} -top-[2px] -left-[2px] border-white`}
              >
                <Text className="text-black text-[10px] font-black">{unreadCount > 99 ? "99+" : unreadCount}</Text>
              </MotiView>
            )}
          </Pressable>

          <MotiView
            from={{ opacity: 0, translateX: -20 }}
            animate={{ opacity: 1, translateX: 0 }}
            transition={{ type: "spring", delay: 100 }}
          >
            <Pressable onPress={onLogoPress} className="active:scale-[0.96]">
              <Text
                className={`text-2xl font-black font-anton tracking-tight ${isLight ? "text-gray-900" : "text-white"}`}
              >
                my.<Text className={isLight ? "text-gray-700" : "text-white/90"}>Eatzy</Text>
              </Text>
            </Pressable>
          </MotiView>
        </View>

        {/* Right: search + cart */}
        <MotiView
          from={{ opacity: 0, translateX: 20 }}
          animate={{ opacity: 1, translateX: 0 }}
          transition={{ type: "spring", delay: 100 }}
          className="flex-row items-center gap-2"
        >
          {!hideSearchIcon && (
            <Pressable onPress={onSearchPress} className="active:scale-95">
              <Glass className={`w-10 h-10 rounded-2xl backdrop-blur-md items-center justify-center ${buttonClass}`}>
                <Search size={20} strokeWidth={2.3} color="#FFFFFF" />
              </Glass>
            </Pressable>
          )}

          <Pressable ref={cartRef} collapsable={false} onPress={onCartPress} className="active:scale-95">
            <CartButton buttonClass={buttonClass} iconColor={iconColor} />
          </Pressable>
        </MotiView>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 50, paddingHorizontal: 12, paddingBottom: 12 },
  solid: { backgroundColor: "#F7F7F7" },
  fade: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 20 },
});

/**
 * What scrolls under the header dissolves (web: a strip masked from 70% on). The part behind the status bar
 * stays when the header slides away, so that the clock remains readable.
 */
export function HeaderFade({ tab, isHidden }: { tab: HomeHeaderProps["tab"]; isHidden: boolean }) {
  const shown = useTabShown(tab, isHidden);
  const insets = useSafeAreaInsets();
  const hiddenBy = useHeaderShift(250);
  const opacity = useMemo(() => Animated.multiply(shown, hiddenBy.interpolate(FADE)), [shown, hiddenBy]);
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.fade, styles.solid, { height: insets.top, opacity: shown }]} />
      <Animated.View pointerEvents="none" style={[styles.fade, { height: insets.top + 64, opacity }]}>
        <LinearGradient
          colors={["#F7F7F7", "#F7F7F7", "rgba(247,247,247,0)"]}
          locations={[0, 0.7, 1]}
          style={{ flex: 1 }}
        />
      </Animated.View>
    </>
  );
}

function CartButton({ buttonClass, iconColor }: { buttonClass: string; iconColor: string }) {
  const { carts } = useCart();
  const cartCount = carts.length;
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 300);
    return () => clearTimeout(t);
  }, [cartCount]);

  return (
    // Web: the button widens (`px-3 w-auto`) once there is something in the cart
    <Glass
      className={`h-10 rounded-2xl backdrop-blur-md items-center justify-center ${cartCount > 0 ? "px-3" : "w-10"} ${buttonClass}`}
    >
      <MotiView animate={{ scale: pulse ? 1.15 : 1 }} transition={{ type: "timing", duration: 150 }}>
        <ShoppingCart size={20} strokeWidth={2.3} color={iconColor} />
        {cartCount > 0 && (
          <MotiView
            key={cartCount}
            from={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300 }}
            className={`${BADGE} -top-2 -right-2 border-white/60`}
          >
            <Text className="text-black text-[10px] font-bold">{cartCount}</Text>
          </MotiView>
        )}
      </MotiView>
    </Glass>
  );
}

/** The shell renders on every page change; without `memo` this would be built again each time. */
export default React.memo(HomeHeader);
